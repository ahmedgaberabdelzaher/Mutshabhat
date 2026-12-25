/**
 * QMT-50 AC1/AC3 guard: the bundled التفسير الميسر must equal the official QuranEnc file, row for row.
 * The official ZIP is read in a separate Node process (node:sqlite) by scripts/lib/quranenc-sqlite.mjs.
 */
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import path from 'path';

import { getQuranRepository } from '@/data';
import {
  getSurahTafsir,
  getTafsir,
  TAFSIR_ATTRIBUTION,
  TAFSIR_ATTRIBUTION_DISPLAY,
  TAFSIR_ATTRIBUTION_LINES,
  TAFSIR_MUYASSAR,
} from '@/data/tafsir';

type Row = { id: number; sura: number; aya: number; translation: string; footnotes: string | null };
const ROOT = path.resolve(__dirname, '../../..');
const ZIP = path.join(ROOT, 'assets/data/tafsir/muyassar/arabic_moyassar.zip');
const ATTRIBUTION =
  'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف. المصدر: موسوعة القرآن الكريم المترجمة (QuranEnc.com)، الإصدار ١٫٠٫٠';

const source = JSON.parse(
  execFileSync(
    process.execPath,
    [
      '--disable-warning=ExperimentalWarning',
      '--input-type=module',
      '-e',
      `import { readQuranEncZip } from ${JSON.stringify(path.join(ROOT, 'scripts/lib/quranenc-sqlite.mjs'))};
       process.stdout.write(JSON.stringify(readQuranEncZip(${JSON.stringify(ZIP)})));`,
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  ).toString('utf8'),
) as { zipSha256: string; sqliteSha256: string; rows: Row[] };

describe('التفسير الميسر bundle (QMT-50)', () => {
  it('is built from the recorded official file (ZIP and SQLite checksums)', () => {
    expect(source.zipSha256).toBe(TAFSIR_MUYASSAR.zipSha256);
    expect(source.sqliteSha256).toBe(TAFSIR_MUYASSAR.sqliteSha256);
    expect(TAFSIR_MUYASSAR.sqliteSha256).toBe('fc13633092c980060a7bcf2b558e88bd276df6c801d8de53f96355ee9e6310c8');
  });

  it('covers all 6,236 ayahs, surah by surah, like the Tanzil text', () => {
    expect(source.rows).toHaveLength(6236);
    expect(TAFSIR_MUYASSAR.rows).toBe(6236);
    const quran = getQuranRepository();
    let total = 0;
    for (let s = 1; s <= 114; s++) {
      const list = getSurahTafsir(s)!;
      expect(list).toHaveLength(quran.getAyahsOfSurah(s).length);
      total += list.length;
    }
    expect(total).toBe(6236);
  });

  it('keeps every text verbatim: bundled text equals the source row (no edit, addition or deletion)', () => {
    for (const r of source.rows) {
      expect(getTafsir(`${r.sura}:${r.aya}`)?.text).toBe(r.translation);
      expect(r.footnotes ?? '').toBe(''); // V1.0.0 has no footnotes; the build fails if that changes
    }
    const canonical = JSON.stringify(source.rows.map((r) => [r.sura, r.aya, r.translation, r.footnotes ?? '']));
    expect(createHash('sha256').update(canonical).digest('hex')).toBe(TAFSIR_MUYASSAR.textSha256);
  });

  it('matches official samples at the boundary surahs', () => {
    const at = (s: number, a: number) => source.rows.find((r) => r.sura === s && r.aya === a)!.translation;
    expect(getTafsir('1:1')!.text.startsWith('أبتدئ قراءة القرآن باسم الله مستعينا به')).toBe(true);
    expect(getTafsir('114:6')!.text).toBe('من شياطين الجن والإنس.');
    for (const [s, a] of [
      [1, 1],
      [1, 7],
      [2, 1],
      [2, 286],
      [9, 1],
      [113, 1],
      [114, 1],
      [114, 6],
    ]) {
      expect(getTafsir(`${s}:${a}`)!.text).toBe(at(s, a));
    }
    expect(getTafsir('114:7')).toBeUndefined();
    expect(getTafsir('115:1')).toBeUndefined();
  });

  it('records the version, source and the exact attribution in the data', () => {
    expect(TAFSIR_MUYASSAR.version).toBe('V1.0.0');
    expect(TAFSIR_MUYASSAR.source).toBe('QuranEnc.com');
    expect(TAFSIR_MUYASSAR.publisher).toBe('مجمع الملك فهد لطباعة المصحف الشريف');
    expect(TAFSIR_ATTRIBUTION).toBe(ATTRIBUTION);
  });

  it('displays the attribution in two lines, broken only after «الشريف.», with the domain bidi-isolated', () => {
    expect(TAFSIR_ATTRIBUTION_LINES).toEqual([
      'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف.',
      'المصدر: موسوعة القرآن الكريم المترجمة (\u2068QuranEnc.com\u2069)، الإصدار ١٫٠٫٠',
    ]);
    expect(TAFSIR_ATTRIBUTION_DISPLAY.replace(/[\u2068\u2069]/g, '')).toBe(ATTRIBUTION);
    // Arabic numerals in the display only; the data keeps V1.0.0.
    expect(TAFSIR_ATTRIBUTION).toContain('١٫٠٫٠');
    expect(TAFSIR_ATTRIBUTION).not.toContain('V1.0.0');
    expect(TAFSIR_MUYASSAR.version).toBe('V1.0.0');
  });

  it('is not review data: no status / review cycle', () => {
    expect(TAFSIR_MUYASSAR).not.toHaveProperty('status');
    expect(TAFSIR_MUYASSAR).not.toHaveProperty('review');
  });
});

describe('lazy loading (QMT-51)', () => {
  it('loads only the opened surah', () => {
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const t = require('@/data/tafsir') as typeof import('@/data/tafsir');
      expect(t.loadedTafsirSurahs()).toEqual([]);
      expect(t.getTafsir('2:255')?.text.length).toBeGreaterThan(0);
      expect(t.loadedTafsirSurahs()).toEqual([2]);
    });
  });
});
