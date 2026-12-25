import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/config/theme';
import { getQuranRepository } from '@/data';
import { getTafsir, TAFSIR_ATTRIBUTION_DISPLAY, TAFSIR_ATTRIBUTION_LINES } from '@/data/tafsir';
import type { AyahId } from '@/domain/quran';
import { toArabicDigits } from '@/lib/arabic-digits';

/** An ayah (or a multi-ayah span) whose tafsir the panel can show. */
export type TafsirTarget = { ayahIds: AyahId[]; role: 'opened' | 'analogue' };

const ROLE_LABEL: Record<TafsirTarget['role'], string> = { opened: 'المفتوحة', analogue: 'النظير' };
const FONT_SIZES = [14, 16, 18, 20, 22, 24];
const DEFAULT_FONT = 1; // 16 px (Figma)

/** «البقرة ٥٨» or «المائدة ١–٢» for a target — the full reference, never a truncated ayah text. */
export function tafsirRef(ayahIds: AyahId[]): string {
  const quran = getQuranRepository();
  const first = quran.getAyah(ayahIds[0]);
  const last = quran.getAyah(ayahIds[ayahIds.length - 1]);
  if (!first || !last) return ayahIds.join('، ');
  return ayahIds.length > 1
    ? `${first.surahName} ${toArabicDigits(first.ayah)}–${toArabicDigits(last.ayah)}`
    : `${first.surahName} ${toArabicDigits(first.ayah)}`;
}

const keyOf = (t: TafsirTarget) => t.ayahIds.join('+');

/**
 * QMT-51: التفسير الميسر for the opened ayah and (when there is one) its current analogue, with a switch between
 * them, adjustable text size, copy, and the required attribution. Reusable: the ayah-screen bottom sheet uses it
 * now, the «التفسير» tab (QMT-56) can render it as is. Text is shown exactly as bundled (QuranEnc V1.0.0).
 */
export function TafsirPanel({
  targets,
  initialKey,
  testID = 'tafsir-panel',
}: {
  /** Opened ayah first, then the analogue in context (if any). */
  targets: TafsirTarget[];
  /** Key (ayahIds joined by '+') of the target selected first; defaults to the first target. Remount (React key) to reset. */
  initialKey?: string;
  testID?: string;
}) {
  const [selected, setSelected] = useState(initialKey ?? (targets[0] ? keyOf(targets[0]) : ''));
  const [font, setFont] = useState(DEFAULT_FONT);
  const [copied, setCopied] = useState(false);
  const current = targets.find((t) => keyOf(t) === selected) ?? targets[0];
  if (!current) return null;
  const entries = current.ayahIds.map((id) => ({ id, text: getTafsir(id)?.text })).filter((e) => e.text !== undefined);
  const size = FONT_SIZES[font];

  const copy = async () => {
    const body = entries.map((e) => (entries.length > 1 ? `(${tafsirRef([e.id])}) ${e.text}` : e.text)).join('\n');
    await Clipboard.setStringAsync(`${tafsirRef(current.ayahIds)}\n${body}\n\n${TAFSIR_ATTRIBUTION_DISPLAY}`);
    setCopied(true);
  };

  return (
    <View style={styles.panel} testID={testID}>
      {targets.length > 1 ? (
        <View style={styles.switch} accessibilityRole="tablist">
          {targets.map((t) => {
            const active = keyOf(t) === keyOf(current);
            return (
              <Pressable
                key={keyOf(t)}
                style={[styles.segment, active && styles.segmentActive]}
                onPress={() => {
                  setSelected(keyOf(t));
                  setCopied(false);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                testID={`tafsir-switch-${keyOf(t)}`}>
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {`${tafsirRef(t.ayahIds)} · ${ROLE_LABEL[t.role]}`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Text style={styles.ref} testID="tafsir-ref">
          {tafsirRef(current.ayahIds)}
        </Text>
      )}

      {entries.map((e) => (
        <View key={e.id} style={styles.entry}>
          {entries.length > 1 ? <Text style={styles.entryRef}>{tafsirRef([e.id])}</Text> : null}
          <Text
            style={[styles.text, { fontSize: size, lineHeight: Math.round(size * 1.85) }]}
            selectable
            testID={`tafsir-text-${e.id}`}>
            {e.text}
          </Text>
        </View>
      ))}

      <View style={styles.divider} />
      {/* Two lines so the only break is after «الشريف.»; each line shrinks slightly rather than wrap again. */}
      <View testID="tafsir-attribution" accessible accessibilityLabel={TAFSIR_ATTRIBUTION_DISPLAY}>
        {TAFSIR_ATTRIBUTION_LINES.map((line, i) => (
          <Text
            key={i}
            style={styles.attribution}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            testID={`tafsir-attribution-line-${i + 1}`}>
            {line}
          </Text>
        ))}
      </View>

      <View style={styles.actions}>
        <ActionButton
          label="تصغير الخط"
          disabled={font === 0}
          onPress={() => setFont((f) => Math.max(0, f - 1))}
          testID="tafsir-font-smaller"
        />
        <ActionButton
          label="تكبير الخط"
          disabled={font === FONT_SIZES.length - 1}
          onPress={() => setFont((f) => Math.min(FONT_SIZES.length - 1, f + 1))}
          testID="tafsir-font-larger"
        />
        <ActionButton label={copied ? 'تم النسخ' : 'نسخ'} onPress={copy} testID="tafsir-copy" />
      </View>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  disabled,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      testID={testID}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.md, width: '100%' },
  switch: { flexDirection: 'row', gap: spacing.xs, padding: 4, borderRadius: 12, backgroundColor: colors.surface2 },
  segment: {
    flex: 1,
    height: 44,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: 14, fontWeight: '500', color: colors.text },
  segmentTextActive: { fontWeight: '700', color: colors.primaryText },
  ref: { fontSize: 15, fontWeight: '700', color: colors.primary },
  entry: { gap: 4 },
  entryRef: { fontSize: 13, fontWeight: '600', color: colors.primary },
  text: { color: colors.text, textAlign: 'auto', writingDirection: 'rtl' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, alignSelf: 'stretch' },
  attribution: { fontSize: 12, lineHeight: 19, color: colors.textMuted, textAlign: 'auto', writingDirection: 'rtl' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  button: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { fontSize: 15, fontWeight: '600', color: colors.text },
});
