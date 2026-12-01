import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { TimelineItem, TimelineKind } from '@/features/match/detail';

const ICON: Record<TimelineKind, string> = {
  goal: '⚽',
  ownGoal: '⚽',
  penalty: '⚽',
  missedPenalty: '❌',
  yellow: '🟨',
  red: '🟥',
  sub: '🔁',
  var: '📺',
};

const NOTE: Partial<Record<TimelineKind, string>> = { ownGoal: 'Own goal', penalty: 'Penalty', missedPenalty: 'Missed penalty' };

/** What happened, minute by minute: your team's events on the left, theirs on the right. */
export function EventsTab({ items }: { items: readonly TimelineItem[] }) {
  return (
    <View>
      {items.map((item) => {
        const text = (
          <View style={[styles.text, item.side === 'away' && styles.textAway]}>
            <ThemedText numberOfLines={1}>{item.player}</ThemedText>
            {item.other || NOTE[item.kind] ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {item.kind === 'sub' ? `↓ ${item.other}` : (NOTE[item.kind] ?? (item.other ? `Assist: ${item.other}` : ''))}
              </ThemedText>
            ) : null}
          </View>
        );
        return (
          <View key={item.key} style={styles.row} accessible accessibilityLabel={`${item.minute} ${item.player}`}>
            {item.side === 'home' ? text : <View style={styles.text} />}
            <View style={styles.middle}>
              <ThemedText type="small" themeColor="textSecondary">
                {item.minute}
              </ThemedText>
              <ThemedText>{ICON[item.kind]}</ThemedText>
            </View>
            {item.side === 'away' ? text : <View style={styles.text} />}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  text: { flex: 1 },
  textAway: { alignItems: 'flex-start' },
  middle: { width: 56, alignItems: 'center' },
});
