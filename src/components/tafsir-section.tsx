import { Link } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Card, Muted, Title } from '@/components/ui';
import { colors } from '@/config/theme';
import { getTafsir, TAFSIR_ATTRIBUTION } from '@/data/tafsir';
import type { AyahId } from '@/domain/quran';

/**
 * QMT-51: التفسير الميسر under the ayah (offline, every build flavor). The text is shown exactly as bundled
 * (no edits, no ads), followed by the attribution QuranEnc requires.
 */
export function TafsirSection({ ayahId }: { ayahId: AyahId }) {
  const tafsir = getTafsir(ayahId);
  if (!tafsir) return null;
  return (
    <Card>
      <Title>التفسير الميسر</Title>
      <Text style={styles.text} testID="tafsir-text" selectable>
        {tafsir.text}
      </Text>
      <Link href="/sources" testID="tafsir-attribution">
        <Muted>{TAFSIR_ATTRIBUTION}</Muted>
      </Link>
    </Card>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 18, lineHeight: 32, color: colors.text, textAlign: 'auto' },
});
