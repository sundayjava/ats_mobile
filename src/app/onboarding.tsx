import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MODAL_BACKDROP, useModalCard } from '@/components/modal-card';
import { Crest } from '@/components/matches/crest';
import { NotificationPrimer } from '@/components/notification-primer';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, Spacing } from '@/constants/theme';
import { POPULAR_CLUBS } from '@/features/club/popular';
import { type Club, MAX_FOLLOWED, useClub } from '@/features/club/store';
import { syncDeviceInBackground } from '@/features/device/background';
import { enableNotifications } from '@/features/notifications/enable';
import { getPermissionState, openPhoneSettings } from '@/features/notifications/setup';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';
import { api } from '@/lib/api';
import { Icon } from '@/components/icon';

interface TeamHit {
  id: number;
  name: string;
  league: Club['league'];
}

/**
 * First launch, and "clubs you follow" later: choose as many clubs as you like
 * (up to the limit), tapping each to follow or unfollow it, then press Done.
 * Only THEN is the notification explanation shown, once, so it comes after
 * the choosing is finished and can talk about what was chosen. Skipping either
 * step is fine and isn't asked again on every launch.
 */
export default function Onboarding() {
  const { t } = useTranslation();
  const theme = useTheme();
  const modalCard = useModalCard();
  const setClubs = useClub((s) => s.setClubs);
  const skip = useClub((s) => s.skip);

  const [text, setText] = useState('');
  const term = useDebounced(text.trim(), 300);
  const searching = term.length >= 2;

  // What is followed so far in this visit; starts from what was already followed, so it can be edited.
  const [selected, setSelected] = useState<Club[]>(() => useClub.getState().clubs);
  // Which of them is "your club": the one the game fines you for, pinned first on Matches. Starts as the one already chosen.
  const [pickedMain, setMain] = useState<number | null>(() => useClub.getState().clubs[0]?.id ?? null);
  const mainId = selected.some((c) => c.id === pickedMain) ? pickedMain : (selected[0]?.id ?? null);

  // Which step: choosing clubs, or being offered notifications.
  const [step, setStep] = useState<'clubs' | 'notify'>('clubs');
  const [outcome, setOutcome] = useState<'blocked' | 'failed' | null>(null);
  const [busy, setBusy] = useState(false);
  // The help card behind the (i) beside "Popular clubs".
  const [helpOpen, setHelpOpen] = useState(false);

  const search = useQuery({
    queryKey: ['team-search', term.toLowerCase()],
    queryFn: ({ signal }) => api<TeamHit[]>(`/mobile/teams/search?q=${encodeURIComponent(term)}`, { signal }),
    enabled: searching,
    staleTime: 10 * 60_000,
  });

  const isFollowed = (id: number) => selected.some((c) => c.id === id);
  // Once the limit is reached the other clubs are greyed out and cannot be picked; only the chosen ones can be undone.
  const atLimit = selected.length >= MAX_FOLLOWED;

  const toggle = (club: Club) => {
    if (isFollowed(club.id)) {
      setSelected((list) => list.filter((c) => c.id !== club.id));
    } else if (!atLimit) {
      setSelected((list) => [...list, { id: club.id, name: club.name, league: club.league }]);
    }
  };

  // The card closes at once and the matches open behind it: nothing waits for the network.
  const finish = () => {
    setStep('clubs');
    // The clubs may have just changed: tell the server, behind the screen.
    syncDeviceInBackground();
    router.replace('/matches');
  };

  /**
   * After the clubs step, whichever way it ended. Someone who already has
   * notifications on (changing their clubs from the Me tab) is not asked again:
   * the new clubs are just saved. Everyone else, including a person who skipped
   * choosing, is offered notifications once.
   */
  const afterClubsStep = async () => {
    let granted = false;
    try {
      granted = (await getPermissionState()) === 'granted';
    } catch {
      // Unknown: offer it, which is harmless.
    }
    if (granted) {
      finish();
      return;
    }
    setStep('notify');
  };

  const done = () => {
    setClubs([...selected.filter((c) => c.id === mainId), ...selected.filter((c) => c.id !== mainId)]);
    void afterClubsStep();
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
        {/* The title, and "Skip for now" at the top right: the whole screen below it is the list. */}
        <View style={styles.top}>
          <ThemedText type="subtitle" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.title}>
            {t('onboarding.title')}
          </ThemedText>
          {selected.length === 0 && (
            <Pressable
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => {
                skip();
                void afterClubsStep();
              }}
              style={styles.skip}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('onboarding.skip')}
              </ThemedText>
            </Pressable>
          )}
        </View>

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
        {atLimit && <ThemedText style={{ color: ACCENT }}>{t('onboarding.limit', { max: MAX_FOLLOWED })}</ThemedText>}
        {selected.length > 1 && (
          <ThemedText type="small" themeColor="textSecondary">
            {t('onboarding.mainHint')}
          </ThemedText>
        )}

        <FlatList showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
          data={searching ? (search.data ?? []) : POPULAR_CLUBS}
          extraData={selected}
          contentContainerStyle={selected.length > 0 ? styles.listWithDone : undefined}
          keyExtractor={(hit) => String(hit.id)}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.listHead}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                {searching ? t('onboarding.results') : t('onboarding.popular')}
              </ThemedText>
              {!searching && (
                <Pressable accessibilityRole="button" accessibilityLabel={t('onboarding.helpLabel')} hitSlop={12} onPress={() => setHelpOpen(true)}>
                  <Icon name="info" size={16} color={theme.textSecondary} />
                </Pressable>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <TeamRow
              club={item}
              followed={isFollowed(item.id)}
              isMain={item.id === mainId}
              canChoose={selected.length > 1}
              onMain={() => setMain(item.id)}
              mainText={t('onboarding.yourClub')}
              mainLabel={t(item.id === mainId ? 'onboarding.mainLabel' : 'onboarding.makeMainLabel', { name: item.name })}
              disabled={atLimit && !isFollowed(item.id)}
              onToggle={toggle}
              followText={t('onboarding.follow')}
              followingText={t('onboarding.following')}
              label={t(isFollowed(item.id) ? 'onboarding.followingLabel' : 'onboarding.followLabel', { name: item.name })}
            />
          )}
        />

        {/* Done: a full-width pill pinned to the bottom, text centred, a dark arrow circle at its right end. */}
        {selected.length > 0 && (
          <View pointerEvents="box-none" style={styles.doneWrap}>
            <Pressable accessibilityRole="button" onPress={done} style={styles.doneButton}>
              <View style={styles.doneSide} />
              <ThemedText type="small" style={styles.doneText}>
                {t('onboarding.doneCount', { count: selected.length })}
              </ThemedText>
              <View style={styles.doneArrow}>
                <Icon name="right" size={18} color="#fff" />
              </View>
            </Pressable>
          </View>
        )}

        <Modal visible={helpOpen} transparent animationType="fade" onRequestClose={() => setHelpOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setHelpOpen(false)} accessibilityLabel={t('onboarding.helpClose')}>
            {/* A tap on the card itself does not close it. */}
            <Pressable accessible={false} style={[styles.helpCard, modalCard]}>
              <ThemedText type="smallBold" style={styles.helpTitle}>
                {t('onboarding.helpTitle')}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.helpText}>
                {t('onboarding.help', { max: MAX_FOLLOWED })}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={() => setHelpOpen(false)} style={styles.helpButton}>
                <ThemedText type="small" style={styles.helpButtonText}>
                  {t('onboarding.helpClose')}
                </ThemedText>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>

        <NotificationPrimer
          visible={step === 'notify'}
          forClub={selected.length > 0}
          busy={busy}
          outcome={outcome}
          onAllow={() => void turnOn()}
          onLater={finish}
          onOpenSettings={() => void openPhoneSettings()}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

/**
 * One club in a list. Not followed: an outlined star and "Follow". Followed: the same
 * button filled with the accent and reading "Following" with a tick, so what is chosen
 * can be seen at a glance, and tapping it again unfollows.
 */
function TeamRow({
  club,
  followed,
  isMain,
  canChoose,
  onMain,
  mainText,
  mainLabel,
  disabled,
  onToggle,
  followText,
  followingText,
  label,
}: {
  club: Club;
  followed: boolean;
  isMain: boolean;
  canChoose: boolean;
  onMain: () => void;
  mainText: string;
  mainLabel: string;
  disabled: boolean;
  onToggle: (club: Club) => void;
  followText: string;
  followingText: string;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: followed, disabled }}
      disabled={disabled}
      accessibilityLabel={label}
      onPress={() => onToggle(club)}
      style={[styles.hit, disabled && styles.dimmed]}>
      <Crest id={club.id} size={32} />
      <View style={{ flex: 1 }}>
        <ThemedText numberOfLines={1}>{club.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {followed && isMain ? `${mainText} · ` : ''}
          {club.league.name} · {club.league.country}
        </ThemedText>
      </View>
      {followed && canChoose && (
        <Pressable accessibilityRole="button" accessibilityLabel={mainLabel} onPress={onMain} hitSlop={8} style={styles.main}>
          <Icon name="star" size={22} color={isMain ? '#f5b301' : '#9ca3af'} solid={isMain} />
        </Pressable>
      )}
      <View style={[styles.follow, followed && styles.followed]}>
        <Icon name={followed ? 'check' : 'star'} size={12} color={followed ? '#fff' : ACCENT} />
        <ThemedText type="small" style={[styles.followText, followed && styles.followedText]}>
          {followed ? followingText : followText}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, padding: Spacing.three, gap: Spacing.three },
  input: { minHeight: 48, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 },
  // The title style's own line height (44) leaves air under the words; trimmed so the space above the search matches the space below it.
  // So the last club is not hidden under the round button.
  listWithDone: { paddingBottom: 56 + Spacing.three * 2 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three, marginBottom: -Spacing.one },
  title: { flexShrink: 1, lineHeight: 36 },
  skip: { minHeight: 36, justifyContent: 'center' },
  listHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.one, paddingBottom: Spacing.one },
  backdrop: { flex: 1, backgroundColor: MODAL_BACKDROP, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  // Colour, edge and shadow come from useModalCard, so every modal matches.
  helpCard: { width: '100%', maxWidth: 420, paddingHorizontal: Spacing.three, paddingVertical: Spacing.three - 2, gap: Spacing.one },
  // Small, at the card's right: the card is the message, the button only closes it.
  helpButton: { alignSelf: 'flex-end', minHeight: 30, paddingHorizontal: Spacing.three, borderRadius: 15, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.one },
  // Snug lines: the small style's own line height (20) is a little loose for a short note.
  helpTitle: { lineHeight: 18 },
  helpText: { lineHeight: 18 },
  helpButtonText: { color: '#fff', fontWeight: '600' },
  dimmed: { opacity: 0.35 },
  hit: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  follow: {
    flexDirection: 'row',
    gap: 4,
    // Snug: the label's own line height is kept small so the padding, not the text box, sets the size.
    minHeight: 26,
    minWidth: 78,
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followed: { backgroundColor: ACCENT },
  main: { padding: 4 },
  // type="small" gives it the app's own font family and weight; only the size and line height are trimmed.
  followText: { color: ACCENT, fontWeight: '600', fontSize: 12, lineHeight: 16 },
  followedText: { color: '#fff' },
  doneWrap: { position: 'absolute', left: Spacing.three, right: Spacing.three, bottom: Spacing.three },
  // The pill wraps the circle: padding is the same all round, so its height is the circle plus
  // that padding. An empty block as wide as the circle sits on the left, keeping the text centred.
  doneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: 28,
    backgroundColor: ACCENT,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  doneSide: { width: 44, height: 44 },
  doneArrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { flex: 1, textAlign: 'center', color: '#fff', fontWeight: '600' },
});
