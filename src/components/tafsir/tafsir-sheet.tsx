import { useEffect, useMemo, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TafsirPanel, type TafsirTarget } from '@/components/tafsir/tafsir-panel';
import { colors, spacing } from '@/config/theme';

const CLOSE_DISTANCE = 100;

/**
 * QMT-51 bottom sheet over the comparison: grabber, «التفسير الميسر» + «إغلاق», then the reusable TafsirPanel.
 * Closes by dragging the grabber/header down, tapping the backdrop, the close button, or the system back gesture.
 */
export function TafsirSheet({
  visible,
  onClose,
  targets,
  initialKey,
}: {
  visible: boolean;
  onClose: () => void;
  targets: TafsirTarget[];
  initialKey?: string;
}) {
  const insets = useSafeAreaInsets();
  const [dragY] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (visible) dragY.setValue(0);
  }, [visible, dragY]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => dragY.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > CLOSE_DISTANCE || g.vy > 1.2) onClose();
          else Animated.spring(dragY, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [dragY, onClose],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} testID="tafsir-sheet-modal">
      <View style={styles.root}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="إغلاق" testID="tafsir-scrim" />
        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(28, insets.bottom + 12), transform: [{ translateY: dragY }] },
          ]}
          testID="tafsir-sheet">
          <View {...pan.panHandlers} style={styles.handleArea} testID="tafsir-sheet-handle">
            <View style={styles.grabber} />
            <View style={styles.titleRow}>
              <Text style={styles.title} accessibilityRole="header">
                التفسير الميسر
              </Text>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" testID="tafsir-close">
                <Text style={styles.close}>إغلاق</Text>
              </Pressable>
            </View>
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <TafsirPanel
              key={`${targets.map((t) => t.ayahIds.join('+')).join(',')}|${initialKey ?? ''}`}
              targets={targets}
              initialKey={initialKey}
            />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.scrim },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '78%',
  },
  handleArea: { paddingTop: 10, paddingHorizontal: 20, gap: spacing.md, alignItems: 'center' },
  grabber: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  close: { fontSize: 15, fontWeight: '600', color: colors.primary },
  body: { paddingHorizontal: 20, paddingTop: spacing.md },
});
