import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Competition, kick-off, venue, referee: always has something to say. */
export function InfoTab({
  competition,
  kickoff,
  venue,
  referee,
}: {
  competition: string;
  kickoff: string;
  venue: string | null;
  referee: string | null;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const rows = [
    [t('match.infoCompetition'), competition],
    [t('match.infoKickoff'), kickoff],
    [t('match.infoVenue'), venue ?? t('match.tbd')],
    [t('match.infoReferee'), referee ?? t('match.tbd')],
  ] as const;
  return (
    <View>
      {rows.map(([label, value], i) => (
        <View key={label} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {label}
          </ThemedText>
          <ThemedText type="smallBold" style={styles.value}>
            {value}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three, paddingVertical: Spacing.three },
  value: { flex: 1, textAlign: 'right' },
});
