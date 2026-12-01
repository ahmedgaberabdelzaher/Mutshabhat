import { Link, Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AnaloguesSection } from '@/components/analogues-section';
import { AyahText } from '@/components/ayah-text';
import { TafsirCollapsed, TafsirSheet, type TafsirTarget } from '@/components/tafsir';
import { Card, LinkRow, Muted, Screen, Title } from '@/components/ui';
import { colors, spacing } from '@/config/theme';
import { getMutashabihatRepository, getQuranRepository, type Analogue } from '@/data';
import type { AyahId } from '@/domain/quran';
import { makeAyahId } from '@/domain/quran';
import { toArabicDigits } from '@/lib/arabic-digits';

type SheetState = { targets: TafsirTarget[]; initialKey: string };

/** Sheet content: the opened ayah and the analogue in context, with the requested one selected. */
function sheetFor(ayahId: AyahId, analogue: Analogue | undefined, select: 'opened' | 'analogue'): SheetState {
  const opened: TafsirTarget = { ayahIds: [ayahId], role: 'opened' };
  const other: TafsirTarget[] = analogue ? [{ ayahIds: analogue.ayahIds, role: 'analogue' }] : [];
  const chosen = select === 'analogue' && other.length ? other[0] : opened;
  return { targets: [opened, ...other], initialKey: chosen.ayahIds.join('+') };
}

export default function AyahScreen() {
  const params = useLocalSearchParams<{ surah: string; ayah: string; tafsir?: string }>();
  const repo = getQuranRepository();
  const ayah = repo.getAyah(makeAyahId(Number(params.surah), Number(params.ayah)));
  // QMT-51: tafsir bottom sheet — the opened ayah and the analogue in context (the one whose «التفسير» was pressed,
  // else the first analogue listed), with the pressed one selected. Deep link: /ayah/2/58?tafsir=7:161 opens it
  // with that analogue selected (?tafsir=2:58 → the opened ayah), e.g. for the «التفسير» tab later (QMT-56).
  const [sheet, setSheet] = useState<SheetState | null>(() => {
    if (!ayah || !params.tafsir) return null;
    const analogues = getMutashabihatRepository().getAnalogues(ayah.id);
    const linked = analogues.find((a) => a.ayahIds.includes(params.tafsir!));
    if (linked) return sheetFor(ayah.id, linked, 'analogue');
    return params.tafsir === ayah.id ? sheetFor(ayah.id, analogues[0], 'opened') : null;
  });
  // The Modal renders above the whole navigator, so hide it while another screen is on top (it comes back on return).
  const focused = useIsFocused();
  const openTafsir = (analogue: Analogue | undefined, select: 'opened' | 'analogue') => {
    if (ayah) setSheet(sheetFor(ayah.id, analogue, select));
  };

  if (!ayah) {
    return (
      <Screen>
        <Muted>الآية غير موجودة.</Muted>
      </Screen>
    );
  }

  const abs = repo.absoluteIndex(ayah.id);
  const prev = repo.ayahAt(abs - 1);
  const next = repo.ayahAt(abs + 1);

  return (
    <Screen>
      <Stack.Screen options={{ title: `${ayah.surahName} ${toArabicDigits(ayah.ayah)}` }} />
      <Card>
        <View style={styles.header}>
          <Title>{`سورة ${ayah.surahName}`}</Title>
          <Text style={styles.ayahNo} testID="ayah-number">{`الآية ${toArabicDigits(ayah.ayah)}`}</Text>
        </View>
        <AyahText ayah={ayah} size="large" testID="ayah-text" />
        <Muted>{`الجزء ${toArabicDigits(ayah.juz)} · الصفحة ${toArabicDigits(ayah.page)} (مصحف المدينة)`}</Muted>
      </Card>

      <AnaloguesSection
        key={ayah.id}
        ayahId={ayah.id}
        onOpenTafsir={(a) => openTafsir(a, 'analogue')}
        footer={(analogues) => <TafsirCollapsed ayahId={ayah.id} onPress={() => openTafsir(analogues[0], 'opened')} />}
      />
      <TafsirSheet
        visible={!!sheet && focused}
        onClose={() => setSheet(null)}
        targets={sheet?.targets ?? []}
        initialKey={sheet?.initialKey}
      />

      <Link href="/sources" style={styles.attribution} testID="ayah-attribution">
        النص من مشروع تنزيل (tanzil.net)، برخصة CC BY 3.0، كما هو من غير تعديل · المصادر
      </Link>

      <View style={styles.nav}>
        {next ? (
          <View style={styles.navItem}>
            <LinkRow
              href={{ pathname: '/ayah/[surah]/[ayah]', params: { surah: String(next.surah), ayah: String(next.ayah) } }}
              title="الآية التالية"
              subtitle={`${next.surahName} ${toArabicDigits(next.ayah)}`}
            />
          </View>
        ) : null}
        {prev ? (
          <View style={styles.navItem}>
            <LinkRow
              href={{ pathname: '/ayah/[surah]/[ayah]', params: { surah: String(prev.surah), ayah: String(prev.ayah) } }}
              title="الآية السابقة"
              subtitle={`${prev.surahName} ${toArabicDigits(prev.ayah)}`}
            />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  ayahNo: { fontSize: 16, color: colors.primary, fontWeight: '700' },
  nav: { gap: spacing.sm },
  navItem: {},
  attribution: { color: colors.primary, fontSize: 14, textDecorationLine: 'underline' },
});
