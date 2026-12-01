import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { TimelineItem, TimelineKind } from '@/features/match/detail';
import { Icon } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';

/** What marks each kind of event: a ball, a coloured card, arrows for a substitution, a screen for VAR. */
function EventMark({ kind, colour }: { kind: TimelineKind; colour: string }) {
  switch (kind) {
    case 'yellow':
      return <View style={[styles.card, { backgroundColor: '#facc15' }]} />;
    case 'red':
      return <View style={[styles.card, { backgroundColor: '#dc2626' }]} />;
    case 'missedPenalty':
      return <Icon name="close" size={18} color="#dc2626" />;
    case 'sub':
      return <Icon name="swap" size={18} color="#16a34a" />;
    case 'var':
      return <Icon name="tv" size={18} color={colour} />;
    default:
      return <Icon name="football" size={18} color={colour} solid />;
  }
}

const NOTE: Partial<Record<TimelineKind, string>> = { ownGoal: 'Own goal', penalty: 'Penalty', missedPenalty: 'Missed penalty' };

/** What happened, minute by minute: your team's events on the left, theirs on the right. */
export function EventsTab({ items }: { items: readonly TimelineItem[] }) {
  const theme = useTheme();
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
              <EventMark kind={item.kind} colour={theme.text} />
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
  middle: { width: 56, alignItems: 'center', gap: 2 },
  card: { width: 12, height: 16, borderRadius: 2 },
});
