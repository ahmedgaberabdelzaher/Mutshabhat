import { render, screen } from '@testing-library/react-native';

import { TafsirPanel } from '@/components/tafsir';
import { getTafsir } from '@/data/tafsir';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

// QMT-51 AC3: the same component must work outside the sheet (the «التفسير» tab in QMT-56).
describe('TafsirPanel (reusable)', () => {
  it('renders standalone, one ayah: reference, full text and attribution', async () => {
    await render(<TafsirPanel targets={[{ ayahIds: ['112:1'], role: 'opened' }]} />);
    expect(screen.getByTestId('tafsir-ref')).toHaveTextContent('الإخلاص ١', { exact: true });
    expect(screen.getByTestId('tafsir-text-112:1').props.children).toBe(getTafsir('112:1')!.text);
    expect(screen.getByTestId('tafsir-attribution')).toBeTruthy();
  });

  it('shows every ayah of a multi-ayah analogue span, each with its reference', async () => {
    await render(
      <TafsirPanel
        targets={[
          { ayahIds: ['2:58'], role: 'opened' },
          { ayahIds: ['7:161', '7:162'], role: 'analogue' },
        ]}
        initialKey="7:161+7:162"
      />,
    );
    expect(screen.getByTestId('tafsir-switch-7:161+7:162')).toHaveTextContent('الأعراف ١٦١–١٦٢ · النظير');
    expect(screen.getByTestId('tafsir-text-7:161').props.children).toBe(getTafsir('7:161')!.text);
    expect(screen.getByTestId('tafsir-text-7:162').props.children).toBe(getTafsir('7:162')!.text);
  });
});
