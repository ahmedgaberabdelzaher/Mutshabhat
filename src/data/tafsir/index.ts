/**
 * QMT-50/51: التفسير الميسر (King Fahd Complex, QuranEnc.com V1.0.0), bundled for offline use.
 *
 * Kept apart from the mutashabihat data on purpose: own folder and module, no draft / review status, and the same
 * text in every build flavor (review, beta, production). The text is shown exactly as in the official file.
 */
import type { AyahId } from '@/domain/quran';

import { SURAH_LOADERS } from './muyassar/loaders';
import META from './muyassar/meta.json';

export type TafsirMeta = typeof META;
export type TafsirEntry = { ayahId: AyahId; text: string };

export const TAFSIR_MUYASSAR: TafsirMeta = META;
/** Exact attribution text decided by the PO (QMT-51), as stored in meta.json (no bidi control characters). */
export const TAFSIR_ATTRIBUTION = META.attribution;

const FSI = '\u2068'; // FIRST STRONG ISOLATE
const PDI = '\u2069'; // POP DIRECTIONAL ISOLATE
const BREAK_AFTER = 'الشريف. ';
const breakAt = TAFSIR_ATTRIBUTION.indexOf(BREAK_AFTER) + BREAK_AFTER.length;
/**
 * The attribution as displayed: two lines, the only allowed break being after «الشريف.», and the domain wrapped in a
 * bidi isolate so «QuranEnc.com» never splits or reorders inside the Arabic line.
 */
export const TAFSIR_ATTRIBUTION_LINES: readonly [string, string] = [
  TAFSIR_ATTRIBUTION.slice(0, breakAt).trimEnd(),
  TAFSIR_ATTRIBUTION.slice(breakAt).replace('QuranEnc.com', `${FSI}QuranEnc.com${PDI}`),
];
/** Single-string display text (used by «نسخ»): the two lines joined by a space, domain isolated. */
export const TAFSIR_ATTRIBUTION_DISPLAY = TAFSIR_ATTRIBUTION_LINES.join(' ');

const cache = new Map<number, string[]>();

/** Tafsir of one surah (loaded on first use, then cached). */
export function getSurahTafsir(surah: number): string[] | undefined {
  let list = cache.get(surah);
  if (!list) {
    const load = SURAH_LOADERS[surah];
    if (!load) return undefined;
    list = load();
    cache.set(surah, list);
  }
  return list;
}

/** Tafsir of one ayah ("2:255"), or undefined for an unknown id. */
export function getTafsir(ayahId: AyahId): TafsirEntry | undefined {
  const [s, a] = ayahId.split(':').map(Number);
  const text = getSurahTafsir(s)?.[a - 1];
  return text === undefined ? undefined : { ayahId, text };
}

/** Test hook: which surahs have been loaded so far (lazy loading check). */
export const loadedTafsirSurahs = () => [...cache.keys()];
