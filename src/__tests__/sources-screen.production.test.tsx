// Each test file has its own module registry, so the build flavor is fixed before the app modules load.
process.env.EXPO_PUBLIC_APP_FLAVOR = 'production';

/* eslint-disable @typescript-eslint/no-require-imports -- modules must load after the flavor is set */
const { renderRouter } = require('expo-router/testing-library');
const SourcesScreen = require('@/app/sources').default;
const HomeScreen = require('@/app/index').default;
/* eslint-enable @typescript-eslint/no-require-imports */

describe('Sources screen — production build (review-only sources gated)', () => {
  it('credits only Tanzil and the font while no approved candidate records are bundled', async () => {
    const screen = await renderRouter({ sources: SourcesScreen }, { initialUrl: '/sources' });
    expect(screen.getByTestId('source-link-tanzil')).toBeTruthy();
    expect(screen.getByTestId('source-link-amiri')).toBeTruthy();
    expect(screen.getByTestId('source-link-muyassar')).toBeTruthy();
    for (const key of ['quranpedia', 'waqar144', 'hifzlink']) {
      expect(screen.queryByTestId(`source-link-${key}`)).toBeNull();
    }
    expect(screen.queryByTestId('sources-review-disclaimer')).toBeNull();
    expect(screen.queryByText(/مرشّحة للمراجعة/)).toBeNull();
  });

  it('home screen records link has no review-only wording («حالته»)', async () => {
    const screen = await renderRouter({ index: HomeScreen }, { initialUrl: '/' });
    expect(screen.getByTestId('records-link')).toBeTruthy();
    expect(screen.queryByText(/حالته/)).toBeNull();
  });
});
