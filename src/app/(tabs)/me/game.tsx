import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useAccount } from '@/features/account/store';
import { formatDollars, LITTER_KINDS } from '@/features/game/litter';
import { Shop } from '@/features/game/shop';
import { StadiumView } from '@/features/game/stadium-view';
import { useGame } from '@/features/game/store';
import { useTheme } from '@/hooks/use-theme';

/** The game: clean the pitch of your own stadium, earn dollars, and spend them on building it up. */
export default function GameScreen() {
  const { t } = useTranslation();
  const status = useAccount((s) => s.status);
  const restore = useAccount((s) => s.restore);

  useEffect(() => {
    if (status === 'loading') void restore();
  }, [status, restore]);

  return (
    <StackScreen title={t('game.title')} scrollable={false}>
      {status === 'loading' ? <Loading /> : status === 'ready' ? <Play /> : <SignInFirst />}
    </StackScreen>
  );
}

function SignInFirst() {
  const { t } = useTranslation();
  return (
    <View style={styles.center}>
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
        {t('game.signInFirst')}
      </ThemedText>
      <Link href={'/me/account' as never} asChild>
        <Pressable accessibilityRole="button" style={styles.primary}>
          <ThemedText style={styles.primaryText}>{t('game.signIn')}</ThemedText>
        </Pressable>
      </Link>
    </View>
  );
}

function Play() {
  const { t } = useTranslation();
  const theme = useTheme();
  const hydrate = useGame((s) => s.hydrate);
  const hydrated = useGame((s) => s.hydrated);
  const balance = useGame((s) => s.balance);
  const owned = useGame((s) => s.owned);
  const litter = useGame((s) => s.litter);
  const nextBatchAt = useGame((s) => s.nextBatchAt);
  const pickUp = useGame((s) => s.pickUp);
  const ensureBatch = useGame((s) => s.ensureBatch);
  const [now, setNow] = useState(() => Date.now());
  const [shop, setShop] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  // Once a second: the countdown to the next batch, and the new batch itself when it is due.
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      ensureBatch();
    }, 1000);
    return () => clearInterval(id);
  }, [ensureBatch]);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 2500);
    return () => clearTimeout(id);
  }, [note]);

  if (!hydrated) return <Loading />;

  const wait = Math.max(0, nextBatchAt - now);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {t('game.cleanThePitch')}
          </ThemedText>
          <ThemedText style={{ fontWeight: '700' }}>
            {litter.length > 0 ? t('game.collected', { done: LITTER_KINDS.length - litter.length, total: LITTER_KINDS.length }) : t('game.spotless')}
          </ThemedText>
        </View>
        <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" themeColor="textSecondary">
            $
          </ThemedText>
          <ThemedText style={{ fontWeight: '700', color: ACCENT }}>{formatDollars(balance)}</ThemedText>
        </View>
      </View>

      <StadiumView
        owned={owned}
        litter={litter}
        onPickUp={(ids) => {
          const pay = pickUp(ids);
          if (pay > 0) setNote(t(useGame.getState().litter.length === 0 ? 'game.spotlessBonus' : 'game.picked', { amount: formatDollars(pay) }));
        }}
        resetKey={resetKey}
      />

      {note ? (
        <View style={styles.note} pointerEvents="none">
          <ThemedText style={{ color: '#fff', fontWeight: '600' }}>{note}</ThemedText>
        </View>
      ) : null}

      <View style={styles.bottom}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
          {litter.length === 0 && wait > 0
            ? t('game.nextLitter', { time: `${Math.floor(wait / 60000)}:${String(Math.floor((wait % 60000) / 1000)).padStart(2, '0')}` })
            : t('game.hint')}
        </ThemedText>
        <Pressable accessibilityRole="button" onPress={() => setResetKey((k) => k + 1)} style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText style={{ fontWeight: '600' }}>{t('game.wholeStadium')}</ThemedText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setShop(true)} style={[styles.chip, { backgroundColor: ACCENT }]}>
          <ThemedText style={{ color: '#fff', fontWeight: '700' }}>{t('game.shop')}</ThemedText>
        </Pressable>
      </View>

      <Shop visible={shop} onClose={() => setShop(false)} onBought={(name) => setNote(t('game.bought', { name }))} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  primary: {
    backgroundColor: ACCENT,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
  primaryText: { color: '#fff', fontWeight: '700' },
  stats: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  stat: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 14,
    gap: 2,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
  },
  note: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: 84,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: Spacing.three,
    borderRadius: 12,
    alignItems: 'center',
  },
});
