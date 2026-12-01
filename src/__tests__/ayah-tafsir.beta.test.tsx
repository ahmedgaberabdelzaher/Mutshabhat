// Each test file has its own module registry, so the build flavor is fixed before the app modules load.
process.env.EXPO_PUBLIC_APP_FLAVOR = 'beta';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

/* eslint-disable @typescript-eslint/no-require-imports -- modules must load after the flavor is set */
const { renderRouter, fireEvent } = require('expo-router/testing-library');
const AyahScreen = require('@/app/ayah/[surah]/[ayah]').default;
const SourcesScreen = require('@/app/sources').default;
const { getTafsir } = require('@/data/tafsir');
/* eslint-enable @typescript-eslint/no-require-imports */

const ATTRIBUTION = 'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف. المصدر: موقع QuranEnc، الإصدار V1.0.0';

describe('التفسير الميسر on the ayah screen — beta build (QMT-51)', () => {
  it('shows the collapsed section and opens the full bundled tafsir (no analogue yet → no switch)', async () => {
    const screen = await renderRouter({ 'ayah/[surah]/[ayah]': AyahScreen }, { initialUrl: '/ayah/2/255' });
    expect(screen.getByTestId('no-analogues')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tafsir-collapsed'));
    expect(screen.getByTestId('tafsir-ref')).toHaveTextContent('البقرة ٢٥٥', { exact: true });
    expect(screen.queryByTestId('tafsir-switch-2:255')).toBeNull();
    expect(screen.getByTestId('tafsir-text-2:255').props.children).toBe(getTafsir('2:255').text);
    expect(screen.getByTestId('tafsir-attribution')).toHaveTextContent(ATTRIBUTION, { exact: true });
  });

  it('credits the tafsir on the sources screen', async () => {
    const screen = await renderRouter({ sources: SourcesScreen }, { initialUrl: '/sources' });
    expect(screen.getByText(ATTRIBUTION)).toBeTruthy();
  });
});
