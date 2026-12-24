import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { type PieceGroup, PIECES } from './art/layers.generated';
import { formatDollars } from './litter';
import { type BuyResult, canBuy, useGame } from './store';

const GROUPS: PieceGroup[] = ['Pitch', 'Structure', 'Technology', 'Atmosphere', 'Outside'];

/** The stadium shop: every piece of the artwork, what it costs, and what it needs first. */
export function Shop({ visible, onClose, onBought }: { visible: boolean; onClose: () => void; onBought?: (name: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const balance = useGame((s) => s.balance);
  const owned = useGame((s) => s.owned);
  const buy = useGame((s) => s.buy);

  const press = (id: string, name: string) => {
    if (buy(id) === ('ok' as BuyResult)) onBought?.(name);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={styles.bar}>
            <ThemedText type="subtitle" style={{ flex: 1, fontSize: 26, lineHeight: 32 }}>
              {t('game.shop')}
            </ThemedText>
            <ThemedText style={{ color: ACCENT, fontWeight: '700' }}>{formatDollars(balance)}</ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('game.close')}
              onPress={onClose}
              hitSlop={10}
              style={[styles.close, { backgroundColor: theme.backgroundElement }]}
            >
              <ThemedText style={{ fontWeight: '700' }}>{t('game.close')}</ThemedText>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            <ThemedText type="small" themeColor="textSecondary">
              {t('game.shopIntro')}
            </ThemedText>
            {GROUPS.map((group) => (
              <View key={group} style={{ gap: Spacing.two }}>
                <ThemedText type="small" themeColor="textSecondary" style={styles.groupTitle}>
                  {t(`game.group_${group}`)}
                </ThemedText>
                {PIECES.filter((p) => p.group === group).map((piece) => {
                  const state = canBuy(piece.id, owned, balance);
                  const missing = piece.needs.find((n) => !owned.includes(n));
                  const missingName = PIECES.find((p) => p.id === missing)?.name ?? '';
                  return (
                    <View key={piece.id} style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <ThemedText style={{ fontWeight: '600' }}>{piece.name}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {state === 'owned' ? t('game.owned') : state === 'needs' ? t('game.needs', { name: missingName }) : `${formatDollars(piece.cost)}`}
                        </ThemedText>
                      </View>
                      {state === 'owned' ? (
                        <ThemedText style={{ color: '#16a34a', fontWeight: '700' }}>✓</ThemedText>
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ disabled: state !== 'ok' }}
                          disabled={state !== 'ok'}
                          onPress={() => press(piece.id, piece.name)}
                          style={[
                            styles.buy,
                            {
                              backgroundColor: state === 'ok' ? ACCENT : theme.backgroundSelected,
                            },
                          ]}
                        >
                          <ThemedText
                            style={{
                              color: state === 'ok' ? '#fff' : theme.textSecondary,
                              fontWeight: '700',
                            }}
                          >
                            {state === 'poor' ? t('game.tooPoor') : t('game.buy')}
                          </ThemedText>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    minHeight: 56,
  },
  close: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
  },
  list: { padding: Spacing.three, gap: Spacing.four },
  groupTitle: { textTransform: 'uppercase', letterSpacing: 0.6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: 14,
  },
  buy: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
  },
});
