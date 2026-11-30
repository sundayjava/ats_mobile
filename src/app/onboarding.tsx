import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, Spacing } from '@/constants/theme';
import { type Club, useClub } from '@/features/club/store';
import { enableNotifications } from '@/features/notifications/enable';
import { getPermissionState, openPhoneSettings } from '@/features/notifications/setup';
import { syncSubscriptions } from '@/features/device/register';
import { api } from '@/lib/api';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';

interface TeamHit {
  id: number;
  name: string;
  league: Club['league'];
}

/**
 * First launch, and "change club" later: pick a club, then (once, in our own
 * words) offer goal notifications. Skipping either is fine and not asked
 * again on every launch.
 */
export default function Onboarding() {
  const { t } = useTranslation();
  const theme = useTheme();
  const choose = useClub((s) => s.choose);
  const skip = useClub((s) => s.skip);

  const [text, setText] = useState('');
  const term = useDebounced(text.trim(), 300);
  // Which step: choosing a club, or being offered notifications (with the club chosen, or none).
  const [step, setStep] = useState<'club' | 'notify'>('club');
  const [picked, setPicked] = useState<Club | null>(null);
  const [outcome, setOutcome] = useState<'blocked' | 'failed' | null>(null);
  const [busy, setBusy] = useState(false);

  const search = useQuery({
    queryKey: ['team-search', term.toLowerCase()],
    queryFn: ({ signal }) => api<TeamHit[]>(`/mobile/teams/search?q=${encodeURIComponent(term)}`, { signal }),
    enabled: term.length >= 2,
    staleTime: 10 * 60_000,
  });

  const finish = () => router.replace('/matches');

  /**
   * After the club step, whichever way it ended. Someone who already has
   * notifications on (changing club from the Me tab) is not asked again: their
   * new club is just saved. Everyone else, including a person who skipped
   * choosing a club, is offered notifications once.
   */
  const afterClubStep = async (club: Club | null) => {
    setPicked(club);
    let granted = false;
    try {
      granted = (await getPermissionState()) === 'granted';
    } catch {
      // Unknown: offer it, which is harmless.
    }
    if (granted) {
      if (club) await syncSubscriptions(club.id).catch(() => undefined);
      finish();
      return;
    }
    setStep('notify');
  };

  if (step === 'notify') {
    const turnOn = async () => {
      setBusy(true);
      const result = await enableNotifications(picked?.id ?? null);
      setBusy(false);
      if (result === 'enabled' || result === 'declined') finish();
      else setOutcome(result);
    };

    return (
      <ThemedView style={styles.root}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.primer}>
            <ThemedText type="subtitle" accessibilityRole="header">
              {t(picked ? 'notifications.primer.title' : 'notifications.primer.titleNoClub')}
            </ThemedText>
            <ThemedText themeColor="textSecondary">
              {t(picked ? 'notifications.primer.body' : 'notifications.primer.bodyNoClub')}
            </ThemedText>
            {outcome === 'blocked' && <ThemedText>{t('notifications.primer.blocked')}</ThemedText>}
            {outcome === 'failed' && <ThemedText>{t('matches.error')}</ThemedText>}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={outcome === 'blocked' ? () => void openPhoneSettings() : turnOn}
            style={[styles.primary, busy && { opacity: 0.6 }]}>
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={styles.primaryText}>
                {outcome === 'blocked' ? t('notifications.primer.openSettings') : t('notifications.primer.allow')}
              </ThemedText>
            )}
          </Pressable>
          <Pressable accessibilityRole="button" onPress={finish} style={styles.secondary}>
            <ThemedText themeColor="textSecondary">{t('notifications.primer.later')}</ThemedText>
          </Pressable>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <ThemedText type="subtitle" accessibilityRole="header">
          {t('onboarding.title')}
        </ThemedText>
        <ThemedText themeColor="textSecondary">{t('onboarding.subtitle')}</ThemedText>

        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('onboarding.search')}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={t('onboarding.search')}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        />

        {term.length >= 2 && search.isPending && <ThemedText themeColor="textSecondary">{t('onboarding.searching')}</ThemedText>}
        {search.isError && <ThemedText themeColor="textSecondary">{t('onboarding.searchError')}</ThemedText>}
        {search.isSuccess && search.data.length === 0 && (
          <ThemedText themeColor="textSecondary">{t('onboarding.noResults')}</ThemedText>
        )}

        <FlatList
          data={search.data ?? []}
          keyExtractor={(hit) => String(hit.id)}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.followLabel', { name: item.name })}
              onPress={() => {
                const club = { id: item.id, name: item.name, league: item.league };
                choose(club);
                void afterClubStep(club);
              }}
              style={styles.hit}>
              <Crest id={item.id} size={32} />
              <View style={{ flex: 1 }}>
                <ThemedText numberOfLines={1}>{item.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {item.league.name} · {item.league.country}
                </ThemedText>
              </View>
              {/* On the right of every result: what tapping does. */}
              <View style={styles.follow}>
                <ThemedText style={styles.followText}>★ {t('onboarding.follow')}</ThemedText>
              </View>
            </Pressable>
          )}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            skip();
            void afterClubStep(null);
          }}
          style={styles.secondary}>
          <ThemedText themeColor="textSecondary">{t('onboarding.skip')}</ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, padding: Spacing.three, gap: Spacing.three },
  input: { minHeight: 48, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 },
  follow: {
    minHeight: 36,
    paddingHorizontal: Spacing.three,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followText: { color: ACCENT, fontWeight: '600', fontSize: 14 },
  hit: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  primer: { flex: 1, justifyContent: 'center', gap: Spacing.three },
  primary: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '600' },
  secondary: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
