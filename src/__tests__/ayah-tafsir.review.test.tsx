// Each test file has its own module registry, so the build flavor is fixed before the app modules load.
process.env.EXPO_PUBLIC_APP_FLAVOR = 'review';

/* eslint-disable @typescript-eslint/no-require-imports -- modules must load after the flavor is set */
const { renderRouter } = require('expo-router/testing-library');
const AyahScreen = require('@/app/ayah/[surah]/[ayah]').default;
const SourcesScreen = require('@/app/sources').default;
const { getTafsir } = require('@/data/tafsir');
/* eslint-enable @typescript-eslint/no-require-imports */

const ATTRIBUTION = 'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف. المصدر: QuranEnc.com، الإصدار V1.0.0';

describe('التفسير الميسر on the ayah screen — review build (QMT-51)', () => {
  it('shows the full bundled tafsir under the surah name / ayah number, with the exact attribution', async () => {
    const screen = await renderRouter({ 'ayah/[surah]/[ayah]': AyahScreen }, { initialUrl: '/ayah/2/255' });
    expect(screen.getByTestId('ayah-number')).toHaveTextContent('الآية ٢٥٥');
    expect(screen.getByTestId('tafsir-text')).toHaveTextContent(getTafsir('2:255').text, { exact: true });
    expect(screen.getByTestId('tafsir-attribution')).toHaveTextContent(ATTRIBUTION, { exact: true });
  });

  it('credits the tafsir on the sources screen', async () => {
    const screen = await renderRouter({ sources: SourcesScreen }, { initialUrl: '/sources' });
    expect(screen.getByTestId('source-link-muyassar')).toHaveTextContent('https://quranenc.com/');
    expect(screen.getByText(ATTRIBUTION)).toBeTruthy();
  });
});
