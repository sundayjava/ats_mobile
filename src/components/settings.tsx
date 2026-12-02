import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icons/data';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A titled group of rows in one rounded card, the way a phone's own settings are laid out. */
export function Section({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      {title ? (
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
          {title.toUpperCase()}
        </ThemedText>
      ) : null}
      <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>{children}</View>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.sectionTitle}>
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

/**
 * One row: an icon, a label (and a small line under it), a value on the right and a chevron when it
 * opens something. A row with no `onPress` is information only. `divider` draws the line above it.
 */
export function Row({
  icon,
  leading,
  label,
  note,
  value,
  onPress,
  trailing,
  disabled,
  divider = true,
}: {
  icon?: IconName;
  /** Something other than an icon at the start (a club's badge). */
  leading?: ReactNode;
  label: string;
  note?: string;
  value?: string;
  onPress?: () => void;
  /** Something at the end in place of the chevron: a switch or a tick. */
  trailing?: ReactNode;
  disabled?: boolean;
  divider?: boolean;
}) {
  const theme = useTheme();
  const body = (
    <View style={[styles.row, disabled && { opacity: 0.5 }, divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }]}>
      {leading ?? (icon ? <Icon name={icon} size={22} color={theme.text} /> : null)}
      <View style={styles.text}>
        <ThemedText numberOfLines={1}>{label}</ThemedText>
        {note ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {note}
          </ThemedText>
        ) : null}
      </View>
      {value ? (
        <ThemedText themeColor="textSecondary" numberOfLines={1} style={styles.value}>
          {value}
        </ThemedText>
      ) : null}
      {trailing ?? (onPress ? <Icon name="right" size={18} color={theme.textSecondary} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} disabled={disabled} onPress={onPress}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.one },
  sectionTitle: { paddingHorizontal: Spacing.two },
  card: { borderRadius: 16, overflow: 'hidden' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three },
  text: { flex: 1 },
  value: { maxWidth: '45%' },
});
