import { Link, router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useAccount } from '@/features/account/store';
import { formatDollars, BATCH_SIZE, localDay } from '@/features/game/litter';
import { GAME_KEYS } from '@/features/game/local-data';
import { fetchMyPredictions } from '@/features/game/api';
import { FineCard } from '@/features/game/fine-card';
import { type Mood, RefereeStrip } from '@/features/game/referee';
import { useNight } from '@/features/game/night';
import { Shop } from '@/features/game/shop';
import { StadiumView, type TouchMode, type ViewCommand } from '@/features/game/stadium-view';
import { useGame } from '@/features/game/store';
import { selectPrimary, useClub } from '@/features/club/store';
import { useTheme } from '@/hooks/use-theme';

const GREETED = GAME_KEYS.greeted;
const PREDICTIONS_SEEN = GAME_KEYS.predictionsSeen;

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

/** What the referee is saying: something just said (a greeting, a reward, a purchase), or what the game needs him to say now. */
type Speech = { key: string; text: string; mood: Mood };

/**
 * The referee under the pitch. He ticks by himself each second (the countdown), and his bubble never changes height, so
 * nothing around him moves.
 */
function Referee({ mode, said }: { mode: TouchMode; said: Speech | null }) {
  const { t } = useTranslation();
  const claim = useGame((s) => s.claim);
  const empty = useGame((s) => s.litter.length === 0);
  const fined = useGame((s) => s.fines.length > 0);
  const sentOff = useGame((s) => s.lockedDay === localDay(Date.now()));
  const nextBatchAt = useGame((s) => s.nextBatchAt);
  const [now, setNow] = useState(() => Date.now());
  const claimReward = useGame((s) => s.claimReward);
  useEffect(() => {
    if (!empty) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [empty]);
  const wait = Math.max(0, nextBatchAt - now);

  // What must be dealt with comes before anything he just said.
  const line: Speech = fined
    ? { key: 'fined', text: t('game.ref_fined'), mood: 'yellow' }
    : sentOff
      ? { key: 'sentOff', text: t('game.sentOff'), mood: 'red' }
      : claim === 'failed'
        ? { key: 'failed', text: t('game.claimFailed'), mood: 'point' }
        : (said ??
          (empty && wait > 0
            ? {
                key: 'next',
                text: t('game.nextLitter', { time: `${Math.floor(wait / 3600000)}h ${String(Math.floor((wait % 3600000) / 60000)).padStart(2, '0')}m` }),
                mood: 'idle',
              }
            : { key: mode, text: t(mode === 'clean' ? 'game.hintClean' : 'game.hintMove'), mood: 'idle' }));

  return (
    <RefereeStrip
      mood={line.mood}
      text={line.text}
      lineKey={line.key}
      action={
        claim === 'failed' ? (
          <Pressable accessibilityRole="button" onPress={() => void claimReward()} style={[styles.chip, { backgroundColor: ACCENT }]}>
            <ThemedText style={{ color: '#fff', fontWeight: '700' }}>{t('game.retry')}</ThemedText>
          </Pressable>
        ) : null
      }
    />
  );
}

function Play() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [night, toggleNight] = useNight();
  const userId = useAccount((s) => s.user?.id ?? null);
  const hydrate = useGame((s) => s.hydrate);
  const fines = useGame((s) => s.fines);
  const sentOff = useGame((s) => s.lockedDay === localDay(Date.now()));
  const favouriteId = useGame((s) => s.favourite?.teamId ?? null);
  const chooseTeam = useGame((s) => s.chooseTeam);
  const club = useClub(selectPrimary);
  const devFine = useGame((s) => s.devFine);
  const nickname = useAccount((s) => s.profile?.nickname ?? '');
  const hydrated = useGame((s) => s.hydrated);
  const balance = useGame((s) => s.balance);
  const owned = useGame((s) => s.owned);
  const litter = useGame((s) => s.litter);
  const pickUp = useGame((s) => s.pickUp);
  const ensureBatch = useGame((s) => s.ensureBatch);
  const devGrant = useGame((s) => s.devGrant);
  const devNewLitter = useGame((s) => s.devNewLitter);
  const devReset = useGame((s) => s.devReset);
  const [shop, setShop] = useState(false);
  const [command, setCommand] = useState<ViewCommand>({ kind: 'pitch', n: 0 });
  const [mode, setMode] = useState<TouchMode>('clean');
  const [note, setNote] = useState<string | null>(null);
  const [said, setSaid] = useState<Speech | null>(null);
  const say = useCallback((text: string, mood: Mood) => setSaid({ key: `${Date.now()}`, text, mood }), []);
  // What he just said is only said for a few seconds; then he goes back to what the game needs.
  useEffect(() => {
    if (!said) return;
    const id = setTimeout(() => setSaid(null), 6000);
    return () => clearTimeout(id);
  }, [said]);

  useEffect(() => {
    if (userId) void hydrate(userId);
  }, [hydrate, userId]);
  // The club the player starred as theirs is the one they support in the game: the server is told whenever it differs.
  const clubId = club?.id ?? null;
  const clubName = club?.name ?? null;
  useEffect(() => {
    if (hydrated && clubId !== null && clubName && favouriteId !== clubId) void chooseTeam(clubId, clubName);
  }, [hydrated, clubId, clubName, favouriteId, chooseTeam]);
  // The reward was paid: say so once.
  useEffect(
    () =>
      useGame.subscribe((state, prev) => {
        if (state.lastReward && state.lastReward !== prev.lastReward) say(t('game.ref_cleaned', { amount: formatDollars(state.lastReward.dollars) }), 'cheer');
      }),
    [t, say],
  );
  // Predictions that were paid since you were last here: he tells you.
  useEffect(() => {
    if (!hydrated) return;
    void (async () => {
      try {
        const seen = Number((await AsyncStorage.getItem(PREDICTIONS_SEEN)) ?? 0);
        const paid = (await fetchMyPredictions()).filter((p) => p.status === 'SETTLED' && p.settledAt && Date.parse(p.settledAt) > seen);
        if (paid.length === 0) return;
        await AsyncStorage.setItem(PREDICTIONS_SEEN, String(Math.max(...paid.map((p) => Date.parse(p.settledAt!)))));
        const cents = paid.reduce((n, p) => n + p.rewardCents, 0);
        if (cents > 0) {
          say(t('game.ref_predicted', { amount: formatDollars(cents / 100) }), 'cheer');
          void useGame.getState().refresh();
        }
      } catch {
        // Offline: he will tell you next time.
      }
    })();
  }, [hydrated, say, t]);
  // Once a day, the first time he sees you, he says hello.
  useEffect(() => {
    if (!hydrated) return;
    const today = localDay(Date.now());
    void AsyncStorage.getItem(GREETED).then((last) => {
      if (last === today) return;
      void AsyncStorage.setItem(GREETED, today).catch(() => undefined);
      const clean = useGame.getState().litter.length === 0;
      say(t(clean ? 'game.ref_greetClean' : 'game.ref_greet', { name: nickname }), 'whistle');
    });
  }, [hydrated, nickname, say, t]);
  // Once a second: the new batch, when it is due. (The countdown ticks inside its own small component, so this screen stays still.)
  useEffect(() => {
    const id = setInterval(() => ensureBatch(), 1000);
    return () => clearInterval(id);
  }, [ensureBatch]);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 2500);
    return () => clearTimeout(id);
  }, [note]);

  if (!hydrated) return <Loading />;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {t('game.cleanThePitch')}
          </ThemedText>
          <ThemedText style={{ fontWeight: '700' }}>
            {litter.length > 0 ? t('game.collected', { done: BATCH_SIZE - litter.length, total: BATCH_SIZE }) : t('game.spotless')}
          </ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            club
              ? Alert.alert(t('game.yourTeam'), t('game.teamRules'), [
                  { text: t('game.close') },
                  { text: t('game.changeClub'), onPress: () => router.push('/me/clubs' as never) },
                ])
              : router.push('/onboarding')
          }
          style={[styles.stat, { backgroundColor: theme.backgroundElement }]}
        >
          <ThemedText type="small" themeColor="textSecondary">
            {t('game.yourTeam')}
          </ThemedText>
          <ThemedText style={{ fontWeight: '700' }} numberOfLines={1}>
            {club ? club.name : t('game.chooseTeam')}
          </ThemedText>
        </Pressable>
        <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" themeColor="textSecondary">
            $
          </ThemedText>
          <ThemedText style={{ fontWeight: '700', color: ACCENT }}>{formatDollars(balance)}</ThemedText>
        </View>
      </View>

      <View style={styles.modes}>
        {(['clean', 'move'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === m }}
            onPress={() => setMode(m)}
            style={[styles.mode, { backgroundColor: mode === m ? ACCENT : theme.backgroundElement }]}
          >
            <ThemedText style={{ fontWeight: '700', color: mode === m ? '#fff' : theme.text }}>
              {t(m === 'clean' ? 'game.modeClean' : 'game.modeMove')}
            </ThemedText>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(night ? 'game.switchToDay' : 'game.switchToNight')}
          onPress={toggleNight}
          hitSlop={6}
          style={[styles.mode, { flex: 0, paddingHorizontal: Spacing.three, backgroundColor: theme.backgroundElement }]}
        >
          <Icon name={night ? 'sun' : 'moon'} size={20} color={theme.text} />
        </Pressable>
      </View>

      <View style={{ flex: 1 }}>
        <StadiumView owned={owned} litter={litter} onPickUp={pickUp} mode={mode} command={command} night={night} />
        {fines.length > 0 ? <FineCard fine={fines[0]} more={fines.length - 1} /> : null}
        {fines.length === 0 && sentOff ? (
          <View style={styles.sentOff} pointerEvents="none">
            <ThemedText style={{ color: '#fff', fontWeight: '700', textAlign: 'center' }}>{t('game.sentOff')}</ThemedText>
          </View>
        ) : null}
      </View>

      {note ? (
        <View style={styles.note} pointerEvents="none">
          <ThemedText style={{ color: '#fff', fontWeight: '600' }}>{note}</ThemedText>
        </View>
      ) : null}

      <Referee mode={mode} said={said} />

      {__DEV__ ? (
        <View style={styles.dev}>
          <ThemedText type="small" themeColor="textSecondary">
            Test tools
          </ThemedText>
          {[
            ['+$500', () => void devGrant(500).then((e) => e && setNote(e))],
            ['+$5,000', () => void devGrant(5000).then((e) => e && setNote(e))],
            ['New rubbish', () => devNewLitter()],
            ['Yellow', () => void devFine('YELLOW').then((e) => e && setNote(e))],
            ['Red', () => void devFine('RED').then((e) => e && setNote(e))],
            ['Penalty', () => void devFine('PENALTY').then((e) => e && setNote(e))],
            ['Reset all', () => void devReset().then((e) => e && setNote(e))],
          ].map(([label, run]) => (
            <Pressable
              key={label as string}
              accessibilityRole="button"
              onPress={run as () => void}
              style={[styles.devChip, { backgroundColor: theme.backgroundElement }]}
            >
              <ThemedText type="small" style={{ fontWeight: '700' }}>
                {label as string}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.bottom}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setCommand((c) => ({ kind: 'pitch', n: c.n + 1 }))}
          style={[styles.chip, { backgroundColor: theme.backgroundElement }]}
        >
          <ThemedText style={{ fontWeight: '600' }}>{t('game.centrePitch')}</ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setCommand((c) => ({ kind: 'whole', n: c.n + 1 }))}
          style={[styles.chip, { backgroundColor: theme.backgroundElement }]}
        >
          <ThemedText style={{ fontWeight: '600' }}>{t('game.wholeStadium')}</ThemedText>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" onPress={() => setShop(true)} style={[styles.chip, { backgroundColor: ACCENT }]}>
          <ThemedText style={{ color: '#fff', fontWeight: '700' }}>{t('game.shop')}</ThemedText>
        </Pressable>
      </View>

      <Shop visible={shop} onClose={() => setShop(false)} onBought={(name) => say(t('game.ref_bought', { name }), 'cheer')} />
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
  modes: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  mode: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two, borderRadius: 999 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, height: 52 },
  dev: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  devChip: { paddingHorizontal: Spacing.two, paddingVertical: 6, borderRadius: 999 },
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
  sentOff: {
    position: 'absolute',
    top: Spacing.three,
    left: Spacing.three,
    right: Spacing.three,
    backgroundColor: 'rgba(220,38,38,0.92)',
    padding: Spacing.three,
    borderRadius: 12,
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
