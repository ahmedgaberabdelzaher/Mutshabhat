// Each test file has its own module registry, so the build flavor is fixed before the app modules load.
process.env.EXPO_PUBLIC_APP_FLAVOR = 'beta';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

/* eslint-disable @typescript-eslint/no-require-imports -- modules must load after the flavor is set */
const { renderRouter, fireEvent } = require('expo-router/testing-library');
const AyahScreen = require('@/app/ayah/[surah]/[ayah]').default;
const SourcesScreen = require('@/app/sources').default;
const { getTafsir } = require('@/data/tafsir');
/* eslint-enable @typescript-eslint/no-require-imports */

// Exact display text decided by the PO (QMT-51); the domain is bidi-isolated (U+2068 … U+2069) on screen and in copies.
const ATTRIBUTION =
  'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف. المصدر: موسوعة القرآن الكريم المترجمة (QuranEnc.com)، الإصدار ١٫٠٫٠';
const LINE_1 = 'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف.';
const LINE_2 = 'المصدر: موسوعة القرآن الكريم المترجمة (\u2068QuranEnc.com\u2069)، الإصدار ١٫٠٫٠';
const DISPLAY = `${LINE_1} ${LINE_2}`;

describe('التفسير الميسر on the ayah screen — beta build (QMT-51)', () => {
  it('shows the collapsed section and opens the full bundled tafsir (no analogue yet → no switch)', async () => {
    const screen = await renderRouter({ 'ayah/[surah]/[ayah]': AyahScreen }, { initialUrl: '/ayah/2/255' });
    expect(screen.getByTestId('no-analogues')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tafsir-collapsed'));
    expect(screen.getByTestId('tafsir-ref')).toHaveTextContent('البقرة ٢٥٥', { exact: true });
    expect(screen.queryByTestId('tafsir-switch-2:255')).toBeNull();
    expect(screen.getByTestId('tafsir-text-2:255').props.children).toBe(getTafsir('2:255').text);
    expect(screen.getByTestId('tafsir-attribution-line-1')).toHaveTextContent(LINE_1, { exact: true });
    expect(screen.getByTestId('tafsir-attribution-line-2')).toHaveTextContent(LINE_2, { exact: true });
    expect(screen.getByTestId('tafsir-attribution').props.accessibilityLabel).toBe(DISPLAY);
  });

  it('credits the tafsir on the sources screen', async () => {
    const screen = await renderRouter({ sources: SourcesScreen }, { initialUrl: '/sources' });
    expect(screen.getByText(LINE_1)).toBeTruthy();
    expect(screen.getByText(LINE_2)).toBeTruthy();
  });
});
