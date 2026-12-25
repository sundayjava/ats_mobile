import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useAccount } from '@/features/account/store';
import { showRewarded } from '@/features/ads/rewarded';
import { fetchAdStatus, fetchAdTicket, startAd } from '@/features/game/api';
import { waitForPayment } from '@/features/game/ad-poll';
import { formatDollars } from '@/features/game/litter';
import { RefereeFace } from '@/features/game/referee';
import { RequireAccount } from '@/features/game/require-account';
import { useGame } from '@/features/game/store';

const KEY = ['game', 'ads'] as const;

type Say = { text: string; good: boolean };

/** Watch a short video, win dollars: up to seven a day. The server pays, and only once Google confirms the video was watched. */
export default function WatchScreen() {
  const { t } = useTranslation();
  return (
    <RequireAccount title={t('watch.title')}>
      <Watch />
    </RequireAccount>
  );
}

function Watch() {
  const { t } = useTranslation();
  const userId = useAccount((s) => s.user?.id ?? null);
  const outfit = useGame((s) => s.outfit);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: fetchAdStatus, staleTime: 0 });
  const [busy, setBusy] = useState<'starting' | 'waiting' | null>(null);
  const [say, setSay] = useState<Say | null>(null);

  if (query.isPending) return <Loading />;
  const status = query.data;
  if (!status || !userId) {
    return (
      <View style={styles.center}>
        <ThemedText themeColor="textSecondary">{t('watch.error')}</ThemedText>
        <Pressable accessibilityRole="button" onPress={() => void query.refetch()} style={[styles.button, { backgroundColor: ACCENT }]}>
          <ThemedText style={styles.buttonText}>{t('watch.retry')}</ThemedText>
        </Pressable>
      </View>
    );
  }

  const left = status.max - status.watched;
  const reward = formatDollars(status.rewardCents / 100);

  const watch = async () => {
    setSay(null);
    setBusy('starting');
    try {
      const ticket = await startAd();
      const outcome = await showRewarded(userId, ticket.ticketId);
      if (outcome === 'unavailable') return setSay({ text: t('watch.unavailable'), good: false });
      if (outcome === 'dismissed') return setSay({ text: t('watch.dismissed'), good: false });
      setBusy('waiting');
      const result = await waitForPayment(async () => (await fetchAdTicket(ticket.ticketId)).status);
      if (result === 'PAID') {
        setSay({ text: t('watch.paid', { amount: reward }), good: true });
        void useGame.getState().refresh();
      } else {
        setSay({ text: t(result === 'REFUSED' ? 'watch.refused' : 'watch.late'), good: false });
      }
    } catch (e) {
      setSay({ text: e instanceof Error && e.message ? e.message : t('watch.error'), good: false });
    } finally {
      setBusy(null);
      void queryClient.invalidateQueries({ queryKey: KEY });
    }
  };

  return (
    <View style={styles.center}>
      <RefereeFace mood={say?.good ? 'cheer' : 'whistle'} size={96} outfit={outfit} />
      <ThemedText type="subtitle" style={{ textAlign: 'center' }}>
        {t('watch.headline', { amount: reward })}
      </ThemedText>
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
        {left > 0 ? t('watch.left', { left, max: status.max }) : t('watch.none')}
      </ThemedText>
      {left > 0 ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy !== null}
          onPress={() => void watch()}
          style={[styles.button, { backgroundColor: ACCENT, opacity: busy ? 0.6 : 1 }]}
        >
          <ThemedText style={styles.buttonText}>
            {busy === 'waiting' ? t('watch.waiting') : busy === 'starting' ? t('watch.loading') : t('watch.button', { amount: reward })}
          </ThemedText>
        </Pressable>
      ) : null}
      {say ? (
        <ThemedText type="smallBold" style={{ textAlign: 'center', color: say.good ? '#1f9d55' : '#d64545' }}>
          {say.text}
        </ThemedText>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        {t('watch.note')}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: Spacing.three, marginTop: Spacing.five },
  button: { borderRadius: 999, paddingVertical: Spacing.three, paddingHorizontal: Spacing.five, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
});
