import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';

import { FlavorBanner } from '@/components/flavor-banner';
import { Button, Card, LinkRow, Muted, Screen, Title } from '@/components/ui';
import { colors, spacing } from '@/config/theme';
import { getMutashabihatRepository, getQuranRepository } from '@/data';
import { parseAyahInput } from '@/lib/parse-ayah-input';

export default function HomeScreen() {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const go = () => {
    const id = parseAyahInput(input);
    const ayah = id ? getQuranRepository().getAyah(id) : undefined;
    if (!ayah) {
      setError('اكتب رقم السورة ثم رقم الآية، مثل ٢:٢٥٥');
      return;
    }
    setError(null);
    router.push({ pathname: '/ayah/[surah]/[ayah]', params: { surah: String(ayah.surah), ayah: String(ayah.ayah) } });
  };

  return (
    <Screen>
      <FlavorBanner />
      <Card>
        <Title>انتقل إلى آية</Title>
        <TextInput
          value={input}
          onChangeText={setInput}
          onSubmitEditing={go}
          placeholder="السورة:الآية — مثل ٢:٢٥٥"
          placeholderTextColor={colors.textMuted}
          keyboardType="numbers-and-punctuation"
          style={styles.input}
          testID="ayah-input"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button label="فتح الآية" onPress={go} testID="open-ayah" />
      </Card>
      <Title>تصفّح المواضع</Title>
      <LinkRow href="/browse/surah" title="بالسورة" subtitle="مواضع المتشابهات في سورة" testID="browse-surah" />
      <LinkRow href="/browse/juz" title="بالجزء" subtitle="مواضع المتشابهات في جزء" testID="browse-juz" />
      <LinkRow
        href="/browse/page"
        title="بالصفحة"
        subtitle="مواضع المتشابهات في صفحة من مصحف المدينة"
        testID="browse-page"
      />
      <LinkRow
        href="/records"
        title="سجلات المتشابهات"
        subtitle={
          getMutashabihatRepository().policy.flavor === 'review' ? 'كل سجل مع حالته ومصدره' : 'كل متشابه مع مواضعه'
        }
        testID="records-link"
      />
      <LinkRow href="/quran" title="فهرس السور" subtitle="تصفّح نص المصحف سورةً سورة" />
      <LinkRow
        href="/sources"
        title="المصادر والإسناد"
        subtitle="تنزيل (CC BY 3.0) ومصادر المتشابهات والخط"
        testID="sources-link"
      />
      <Muted>نص المصحف من مشروع تنزيل (tanzil.net) برخصة CC BY 3.0، من غير أي تعديل.</Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 18,
    color: colors.text,
    textAlign: 'right',
  },
  error: { color: colors.rejected },
});
