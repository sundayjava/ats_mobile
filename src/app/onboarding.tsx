import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Crest } from '@/components/matches/crest';
import { NotificationPrimer } from '@/components/notification-primer';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, Spacing } from '@/constants/theme';
import { POPULAR_CLUBS } from '@/features/club/popular';
import { type Club, useClub } from '@/features/club/store';
import { enableNotifications } from '@/features/notifications/enable';
import { getPermissionState, openPhoneSettings } from '@/features/notifications/setup';
import { syncDeviceInBackground } from '@/features/device/background';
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

  // The card closes at once and the matches open behind it: nothing waits for the network.
  const searching = term.length >= 2;

  const pick = (club: Club) => {
    choose(club);
    void afterClubStep(club);
  };

  const finish = () => {
    setStep('club');
    // The club may have just changed: tell the server, behind the screen.
    syncDeviceInBackground();
    router.replace('/matches');
  };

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
      // Already allowed: the new club is told to the server behind the screen.
      syncDeviceInBackground();
      finish();
      return;
    }
    setStep('notify');
  };

  const turnOn = async () => {
    setBusy(true);
    const result = await enableNotifications();
    setBusy(false);
    if (result === 'enabled' || result === 'declined') finish();
    else setOutcome(result);
  };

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

        {searching && search.isPending && <ThemedText themeColor="textSecondary">{t('onboarding.searching')}</ThemedText>}
        {search.isError && <ThemedText themeColor="textSecondary">{t('onboarding.searchError')}</ThemedText>}
        {search.isSuccess && search.data.length === 0 && (
          <ThemedText themeColor="textSecondary">{t('onboarding.noResults')}</ThemedText>
        )}

        <FlatList
          data={searching ? (search.data ?? []) : POPULAR_CLUBS}
          ListHeaderComponent={
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.listTitle}>
              {searching ? t('onboarding.results') : t('onboarding.popular')}
            </ThemedText>
          }
          keyExtractor={(hit) => String(hit.id)}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <TeamRow club={item} onPick={pick} followLabel={t('onboarding.follow')} labelFor={(name) => t('onboarding.followLabel', { name })} />}
        />

        <NotificationPrimer
          visible={step === 'notify'}
          forClub={picked !== null}
          busy={busy}
          outcome={outcome}
          onAllow={() => void turnOn()}
          onLater={finish}
          onOpenSettings={() => void openPhoneSettings()}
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
  listTitle: { paddingTop: Spacing.one, paddingBottom: Spacing.one },
  hit: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  secondary: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});

/** One club in a list: badge, name and league, and what tapping does on the right. */
function TeamRow({
  club,
  onPick,
  followLabel,
  labelFor,
}: {
  club: Club;
  onPick: (club: Club) => void;
  followLabel: string;
  labelFor: (name: string) => string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={labelFor(club.name)}
      onPress={() => onPick({ id: club.id, name: club.name, league: club.league })}
      style={styles.hit}>
      <Crest id={club.id} size={32} />
      <View style={{ flex: 1 }}>
        <ThemedText numberOfLines={1}>{club.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {club.league.name} · {club.league.country}
        </ThemedText>
      </View>
      {/* On the right of every club: what tapping does. */}
      <View style={styles.follow}>
        <ThemedText style={styles.followText}>★ {followLabel}</ThemedText>
      </View>
    </Pressable>
  );
}
