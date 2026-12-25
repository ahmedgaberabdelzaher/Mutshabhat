// Each test file has its own module registry, so the build flavor is fixed before the app modules load.
process.env.EXPO_PUBLIC_APP_FLAVOR = 'production';

// Approved production data does not exist yet (Sprint 1), so production builds are tested with one approved, explicit-lafzi,
// pilot HifzLink record: fallback title (no title in data), a source attribution and an English note.
jest.mock('@/data/datasets', () => ({
  loadBundledDataset: (kind: string) => {
    if (kind !== 'production') throw new Error('review dataset must not load in beta/production');
    return {
      schemaVersion: 1,
      kind: 'production',
      datasetVersion: 1,
      groups: [
        {
          id: 'hifzlink:2:2~27:2',
          members: [
            { ayahId: '2:2', differenceRanges: [] },
            { ayahId: '27:2', differenceRanges: [] },
          ],
          status: 'approved',
          review: { version: 1 },
          source: { name: 'hifzlink' },
          pilot: true,
          similarityType: 'lafzi',
          note: 'HIFZLINK-ENGLISH-NOTE fixture',
        },
      ],
      highlightRules: [],
    };
  },
}));

/* eslint-disable @typescript-eslint/no-require-imports -- modules must load after the flavor is set */
const { renderRouter } = require('expo-router/testing-library');
const RecordsScreen = require('@/app/records').default;
const RecordScreen = require('@/app/record/[id]').default;
const AyahScreen = require('@/app/ayah/[surah]/[ayah]').default;
const SourcesScreen = require('@/app/sources').default;
const SurahPositions = require('@/app/browse/surah/[surah]').default;
const JuzPositions = require('@/app/browse/juz/[juz]').default;
const PagePositions = require('@/app/browse/page/[page]').default;
const { getMutashabihatRepository, getQuranRepository } = require('@/data');
/* eslint-enable @typescript-eslint/no-require-imports */

const ID = 'hifzlink:2:2~27:2';
const NOTE = 'HIFZLINK-ENGLISH-NOTE fixture';

/** No review-only badge, tag, source credit, note or status label anywhere on the screen. */
function expectNoReviewOnlyUi(screen: any) {
  expect(screen.queryByText('عيّنة اللجنة')).toBeNull();
  expect(screen.queryByText(/HifzLink/)).toBeNull();
  expect(screen.queryByText(/المصدر:/)).toBeNull();
  expect(screen.queryByText(/^المصادر/)).toBeNull();
  expect(screen.queryByText(NOTE)).toBeNull();
  expect(screen.queryByText('متشابه لفظي')).toBeNull();
  expect(screen.queryByText('تشابه معنوي')).toBeNull();
  for (const label of ['معتمد', 'مسوّدة', 'قيد المراجعة', 'مرفوض']) expect(screen.queryByText(label)).toBeNull();
}

describe('approved pilot record in the production build — review-only UI stays hidden', () => {
  it('fixture is visible and uses a fallback title (so the fallback type badge would show if ungated)', () => {
    const rows = getMutashabihatRepository().getRecordRows();
    expect(rows.map((r: { id: string }) => r.id)).toEqual([ID]);
    expect(rows[0].pilot).toBe(true);
    expect(rows[0].title).toBeUndefined();
  });

  it('records list', async () => {
    const screen = await renderRouter({ records: RecordsScreen }, { initialUrl: '/records' });
    expect(screen.getByTestId(`record-${ID}`)).toBeTruthy();
    expect(screen.getByTestId(`title-record-${ID}`)).toHaveTextContent(/…$/);
    expect(screen.queryByTestId(`title-record-${ID}-type`)).toBeNull();
    expectNoReviewOnlyUi(screen);
  });

  it('record detail', async () => {
    const screen = await renderRouter(
      { 'record/[id]': RecordScreen },
      { initialUrl: `/record/${encodeURIComponent(ID)}` },
    );
    expect(screen.getByTestId('record-title')).toBeTruthy();
    expect(screen.queryByTestId('record-title-type')).toBeNull();
    expect(screen.queryByTestId(`record-source-${ID}`)).toBeNull();
    expectNoReviewOnlyUi(screen);
  });

  it('ayah screen analogues', async () => {
    const screen = await renderRouter({ 'ayah/[surah]/[ayah]': AyahScreen }, { initialUrl: '/ayah/2/2' });
    expect(screen.getByTestId('analogue-27:2')).toBeTruthy();
    expect(screen.queryByTestId('analogue-pilot-27:2')).toBeNull();
    expect(screen.queryByTestId('title-analogue-27:2-type')).toBeNull();
    expectNoReviewOnlyUi(screen);
  });

  it.each([
    ['surah', SurahPositions, '/browse/surah/2'],
    ['juz', JuzPositions, '/browse/juz/1'],
    ['page', PagePositions, () => `/browse/page/${getQuranRepository().getAyah('2:2').page}`],
  ])('browse positions by %s', async (_by: string, Screen: unknown, url: string | (() => string)) => {
    const screen = await renderRouter(
      { 'browse/surah/[surah]': SurahPositions, 'browse/juz/[juz]': JuzPositions, 'browse/page/[page]': PagePositions },
      { initialUrl: typeof url === 'function' ? url() : url },
    );
    expect(screen.getByTestId('position-2:2')).toBeTruthy();
    expect(screen.queryByTestId('title-position-2:2-type')).toBeNull();
    expectNoReviewOnlyUi(screen);
  });

  it('sources screen credits HifzLink once approved HifzLink records are bundled, but not the other candidate sources', async () => {
    const screen = await renderRouter({ sources: SourcesScreen }, { initialUrl: '/sources' });
    expect(screen.getByTestId('source-link-hifzlink')).toBeTruthy();
    expect(screen.getByTestId('source-link-muyassar')).toBeTruthy();
    expect(screen.queryByTestId('source-link-quranpedia')).toBeNull();
    expect(screen.queryByTestId('source-link-waqar144')).toBeNull();
    expect(screen.queryByText(/مرشّحة للمراجعة/)).toBeNull();
  });
});
