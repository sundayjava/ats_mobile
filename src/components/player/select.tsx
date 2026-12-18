import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { MODAL_BACKDROP, useModalCard } from '@/components/modal-card';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A labelled dropdown over a short list of choices. */
export function Select<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  const theme = useTheme();
  const modalCard = useModalCard();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value)?.label ?? '';
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${current}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(true)} style={[styles.select, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        <ThemedText type="smallBold" numberOfLines={1} style={styles.value}>
          {current}
        </ThemedText>
        <Icon name="down" size={18} color={theme.textSecondary} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityRole="button" style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={[styles.menu, modalCard]}>
            <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}>
              {options.map((o) => {
                const active = o.id === value;
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setOpen(false);
                      onChange(o.id);
                    }}
                    style={[styles.option, active && { backgroundColor: theme.backgroundSelected }]}>
                    <ThemedText style={{ flex: 1, fontWeight: active ? '700' : '400' }}>{o.label}</ThemedText>
                    {active ? <Icon name="check" size={20} color={ACCENT} strokeWidth={3} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  select: { minHeight: 44, borderRadius: 12, paddingHorizontal: Spacing.three, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  value: { flex: 1, textAlign: 'right' },
  backdrop: { flex: 1, backgroundColor: MODAL_BACKDROP, justifyContent: 'center', padding: Spacing.four },
  menu: { maxHeight: '70%', overflow: 'hidden' },
  option: { minHeight: 52, paddingHorizontal: Spacing.three, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
