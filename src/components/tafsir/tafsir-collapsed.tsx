import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/config/theme';
import { getTafsir } from '@/data/tafsir';
import type { AyahId } from '@/domain/quran';

/**
 * QMT-51 AC1: the collapsed «التفسير الميسر» section under the comparison — the title and one line of the opened
 * ayah's tafsir. Pressing it opens the bottom sheet (full text).
 */
export function TafsirCollapsed({ ayahId, onPress }: { ayahId: AyahId; onPress: () => void }) {
  const tafsir = getTafsir(ayahId);
  if (!tafsir) return null;
  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="يفتح التفسير كاملًا في لوحة سفلية"
      testID="tafsir-collapsed">
      <View style={styles.head}>
        <Text style={styles.title}>التفسير الميسر</Text>
        <Text style={styles.more}>عرض التفسير</Text>
      </View>
      <Text style={styles.line} numberOfLines={1} testID="tafsir-collapsed-line">
        {tafsir.text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    gap: 6,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  more: { fontSize: 13, fontWeight: '600', color: colors.primary },
  line: { fontSize: 15, color: colors.textMuted, textAlign: 'auto', writingDirection: 'rtl' },
});
