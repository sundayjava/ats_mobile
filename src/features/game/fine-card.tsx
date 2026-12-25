import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { Fine } from './api';
import { formatDollars } from './litter';
import { RefereeFace } from './referee';
import { useGame } from './store';

const COLOUR = { YELLOW: '#facc15', RED: '#dc2626', PENALTY: '#2563eb' } as const;

/** The referee holds up the card. The player taps to pay the fine; nothing else works until they do. */
export function FineCard({ fine, more }: { fine: Fine; more: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const pay = useGame((s) => s.pay);
  const balance = useGame((s) => s.balance);
  const amount = Math.min(fine.amountCents / 100, balance);
  const colour = COLOUR[fine.card];

  return (
    <View style={styles.scrim}>
      <View style={[styles.card, { backgroundColor: theme.background }]}>
        <View style={styles.face}>
          <RefereeFace mood={fine.card === 'PENALTY' ? 'whistle' : fine.card === 'RED' ? 'red' : 'yellow'} size={88} />
          {fine.card !== 'PENALTY' ? (
            <View style={[styles.cardIcon, { backgroundColor: colour, transform: [{ rotate: '10deg' }] }]} accessibilityElementsHidden />
          ) : null}
        </View>
        <ThemedText type="subtitle" style={{ fontSize: 24, lineHeight: 30, textAlign: 'center' }}>
          {t(`game.fineTitle_${fine.card}`)}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
          {[fine.teamName, fine.player, fine.minute !== null ? `${fine.minute}'` : null].filter(Boolean).join(' · ')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          {t('game.fineText')}
        </ThemedText>
        <Pressable accessibilityRole="button" onPress={() => void pay(fine.id)} style={[styles.pay, { backgroundColor: colour }]}>
          <ThemedText style={{ color: fine.card === 'YELLOW' ? '#111' : '#fff', fontWeight: '800', fontSize: 17 }}>
            {t('game.payFine', { amount: formatDollars(amount) })}
          </ThemedText>
        </Pressable>
        {more > 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t('game.finesLeft', { count: more })}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: { width: '100%', maxWidth: 360, borderRadius: 20, padding: Spacing.four, alignItems: 'center', gap: Spacing.two },
  face: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, marginBottom: Spacing.two },
  cardIcon: { width: 44, height: 62, borderRadius: 6, marginBottom: Spacing.two },
  pay: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: Spacing.three, borderRadius: 999, marginTop: Spacing.two },
});
