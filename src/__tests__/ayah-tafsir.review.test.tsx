// Each test file has its own module registry, so the build flavor is fixed before the app modules load.
process.env.EXPO_PUBLIC_APP_FLAVOR = 'review';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

/* eslint-disable @typescript-eslint/no-require-imports -- modules must load after the flavor is set */
const { renderRouter, fireEvent } = require('expo-router/testing-library');
const Clipboard = require('expo-clipboard');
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
const open = (url: string) => renderRouter({ 'ayah/[surah]/[ayah]': AyahScreen }, { initialUrl: url });

/** testIDs in render order (depth-first), to check where the collapsed section sits. */
function testIdsInOrder(node: unknown, out: string[] = []): string[] {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    node.forEach((n) => testIdsInOrder(n, out));
    return out;
  }
  const n = node as { props?: { testID?: string }; children?: unknown };
  if (n.props?.testID) out.push(n.props.testID);
  testIdsInOrder(n.children, out);
  return out;
}

describe('التفسير الميسر on the ayah screen — review build (QMT-51)', () => {
  it('is collapsed by default (title + one line) and placed under the comparison', async () => {
    const screen = await open('/ayah/2/2');
    expect(screen.getByTestId('tafsir-collapsed')).toHaveTextContent(/التفسير الميسر/);
    expect(screen.getByTestId('tafsir-collapsed-line').props.numberOfLines).toBe(1);
    expect(screen.queryByTestId('tafsir-panel')).toBeNull(); // full text only in the sheet
    const ids = testIdsInOrder(screen.toJSON());
    const lastAnalogue = Math.max(...ids.map((id, i) => (/^analogue-\d+:\d+$/.test(id) ? i : -1)));
    expect(lastAnalogue).toBeGreaterThan(-1);
    expect(ids.indexOf('ayah-text')).toBeLessThan(lastAnalogue);
    expect(ids.indexOf('tafsir-collapsed')).toBeGreaterThan(lastAnalogue);
  });

  it('opens a bottom sheet with the full text, the reference, a switch to the current analogue, and closes', async () => {
    const screen = await open('/ayah/2/2');
    await fireEvent.press(screen.getByTestId('tafsir-collapsed'));
    expect(screen.getByTestId('tafsir-sheet')).toBeTruthy();
    expect(screen.getByTestId('tafsir-text-2:2').props.children).toBe(getTafsir('2:2').text);
    // Opened ayah selected; the analogue in context is the first one listed (pilot first: النمل ٢).
    expect(screen.getByTestId('tafsir-switch-2:2')).toHaveTextContent('البقرة ٢ · المفتوحة');
    expect(screen.getByTestId('tafsir-switch-2:2').props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId('tafsir-switch-27:2')).toHaveTextContent('النمل ٢ · النظير');
    expect(screen.getByTestId('tafsir-attribution-line-1')).toHaveTextContent(LINE_1, { exact: true });
    expect(screen.getByTestId('tafsir-attribution-line-2')).toHaveTextContent(LINE_2, { exact: true });
    expect(screen.getByTestId('tafsir-attribution').props.accessibilityLabel).toBe(DISPLAY);

    await fireEvent.press(screen.getByTestId('tafsir-switch-27:2'));
    expect(screen.getByTestId('tafsir-text-27:2').props.children).toBe(getTafsir('27:2').text);
    expect(screen.queryByTestId('tafsir-text-2:2')).toBeNull();

    await fireEvent.press(screen.getByTestId('tafsir-close'));
    expect(screen.queryByTestId('tafsir-sheet')).toBeNull();
  });

  it('opens from an analogue card with that analogue selected', async () => {
    const screen = await open('/ayah/2/2');
    await fireEvent.press(screen.getByTestId('analogue-tafsir-31:3'));
    expect(screen.getByTestId('tafsir-switch-31:3').props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId('tafsir-text-31:3').props.children).toBe(getTafsir('31:3').text);
    expect(screen.getByTestId('tafsir-switch-2:2')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tafsir-scrim'));
    expect(screen.queryByTestId('tafsir-sheet')).toBeNull();
  });

  it('changes the text size and copies the tafsir with its attribution', async () => {
    const screen = await open('/ayah/2/2');
    await fireEvent.press(screen.getByTestId('tafsir-collapsed'));
    const size = () =>
      [screen.getByTestId('tafsir-text-2:2').props.style]
        .flat(3)
        .reverse()
        .find((x: { fontSize?: number }) => x?.fontSize).fontSize;
    expect(size()).toBe(16);
    await fireEvent.press(screen.getByTestId('tafsir-font-larger'));
    expect(size()).toBe(18);
    await fireEvent.press(screen.getByTestId('tafsir-font-smaller'));
    await fireEvent.press(screen.getByTestId('tafsir-font-smaller'));
    expect(size()).toBe(14);
    await fireEvent.press(screen.getByTestId('tafsir-copy'));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(`البقرة ٢\n${getTafsir('2:2').text}\n\n${DISPLAY}`);
    expect(screen.getByTestId('tafsir-copy')).toHaveTextContent('تم النسخ');
  });

  it('credits the tafsir on the sources screen', async () => {
    const screen = await renderRouter({ sources: SourcesScreen }, { initialUrl: '/sources' });
    expect(screen.getByTestId('source-link-muyassar')).toHaveTextContent('https://quranenc.com/');
    expect(screen.getByText(LINE_1)).toBeTruthy();
    expect(screen.getByText(LINE_2)).toBeTruthy();
  });
});

describe('tafsir deep link (QMT-51)', () => {
  it('/ayah/2/2?tafsir=31:3 opens the sheet with that analogue selected', async () => {
    const screen = await open('/ayah/2/2?tafsir=31:3');
    expect(screen.getByTestId('tafsir-switch-31:3').props.accessibilityState).toMatchObject({ selected: true });
  });
  it('/ayah/2/2?tafsir=2:2 opens it on the opened ayah with the first analogue', async () => {
    const screen = await open('/ayah/2/2?tafsir=2:2');
    expect(screen.getByTestId('tafsir-switch-2:2').props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId('tafsir-switch-27:2')).toBeTruthy();
  });
});
