import { Link } from 'expo-router';
import { getLocales } from 'expo-localization';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { Row, Section } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { checkNickname, type NicknameReason } from '@/features/account/api';
import { looksLikeNickname } from '@/features/account/nickname';
import { type SignInOutcome, useAccount } from '@/features/account/store';
import { useTheme } from '@/hooks/use-theme';
import { ApiError } from '@/lib/api';

/** The game account: sign in with Google, choose a nickname (18 and over only), then sign out or delete it. */
export default function AccountScreen() {
  const { t } = useTranslation();
  const status = useAccount((s) => s.status);
  const restore = useAccount((s) => s.restore);

  // The phone may have been offline when the app opened: look again when this screen is.
  useEffect(() => {
    if (status === 'loading') void restore();
  }, [status, restore]);

  return (
    <StackScreen title={t('account.title')}>
      {status === 'loading' ? <Loading /> : status === 'signedOut' ? <SignedOut /> : status === 'needsProfile' ? <ChooseNickname /> : <SignedIn />}
    </StackScreen>
  );
}

function SignedOut() {
  const { t } = useTranslation();
  const theme = useTheme();
  const signIn = useAccount((s) => s.signIn);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<SignInOutcome | null>(null);

  async function go() {
    setBusy(true);
    setOutcome(null);
    setOutcome(await signIn());
    setBusy(false);
  }

  return (
    <View style={styles.block}>
      <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="subtitle">{t('account.signedOutTitle')}</ThemedText>
        <ThemedText themeColor="textSecondary">{t('account.signedOutBody')}</ThemedText>
      </View>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => void go()} style={[styles.primary, busy && { opacity: 0.6 }]}>
        {busy ? <ActivityIndicator color="#fff" /> : <Icon name="user" size={20} color="#fff" />}
        <ThemedText style={styles.primaryText}>{busy ? t('account.signingIn') : t('account.continueGoogle')}</ThemedText>
      </Pressable>
      {outcome && outcome !== 'ok' ? (
        <ThemedText type="small" style={{ color: '#dc2626' }}>
          {t(`account.${outcome}`)}
        </ThemedText>
      ) : null}
      <Link href={'/info/privacy' as never} asChild>
        <Pressable accessibilityRole="link" style={styles.link}>
          <ThemedText type="small" themeColor="textSecondary">
            {t('account.privacy')}
          </ThemedText>
        </Pressable>
      </Link>
    </View>
  );
}

function ChooseNickname() {
  const { t } = useTranslation();
  const theme = useTheme();
  const chooseNickname = useAccount((s) => s.chooseNickname);
  const [name, setName] = useState('');
  const [adult, setAdult] = useState(false);
  const [saving, setSaving] = useState(false);
  // The server's answer about one particular name. A name typed since then has no answer yet, so it reads as "checking".
  const [answer, setAnswer] = useState<{ name: string; free: boolean; reason: NicknameReason | 'network' | null } | null>(null);

  const trimmed = name.trim();
  const shapeOk = looksLikeNickname(trimmed);
  const verdict: 'idle' | 'checking' | 'free' | 'refused' =
    trimmed.length === 0 ? 'idle' : !shapeOk ? 'refused' : answer?.name === trimmed ? (answer.free ? 'free' : 'refused') : 'checking';
  const problem: NicknameReason | 'network' | null = trimmed.length === 0 ? null : !shapeOk ? 'shape' : answer?.name === trimmed ? answer.reason : null;

  // Ask the server whether the name is free, a moment after typing stops.
  useEffect(() => {
    if (trimmed.length === 0 || !looksLikeNickname(trimmed)) return;
    let current = true;
    const timer = setTimeout(() => {
      checkNickname(trimmed)
        .then((reply) => current && setAnswer({ name: trimmed, free: reply.available, reason: reply.available ? null : (reply.reason ?? 'abuse') }))
        .catch((error) => current && setAnswer({ name: trimmed, free: false, reason: error instanceof ApiError && error.isNetwork ? 'network' : 'abuse' }));
    }, 500);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [trimmed]);

  const ready = verdict === 'free' && adult && !saving;

  async function save() {
    if (!ready) return;
    setSaving(true);
    try {
      await chooseNickname(trimmed, getLocales()[0]?.regionCode?.toUpperCase() ?? undefined);
    } catch (error) {
      setAnswer({
        name: trimmed,
        free: false,
        reason: error instanceof ApiError && error.isNetwork ? 'network' : error instanceof ApiError && error.status === 409 ? 'taken' : 'abuse',
      });
      setSaving(false);
    }
  }

  const message =
    verdict === 'checking'
      ? t('account.nicknameChecking')
      : verdict === 'free'
        ? t('account.nicknameOk')
        : problem === 'network'
          ? t('account.network')
          : problem
            ? t(`account.reason_${problem}`)
            : t('account.nicknameHint');

  return (
    <View style={styles.block}>
      <View style={styles.head}>
        <ThemedText type="subtitle">{t('account.nicknameTitle')}</ThemedText>
        <ThemedText themeColor="textSecondary">{t('account.nicknameBody')}</ThemedText>
      </View>
      <TextInput
        accessibilityLabel={t('account.nicknameLabel')}
        value={name}
        onChangeText={setName}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        placeholder={t('account.nicknameLabel')}
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
      />
      <ThemedText type="small" style={{ color: verdict === 'free' ? '#16a34a' : verdict === 'refused' ? '#dc2626' : theme.textSecondary }}>
        {message}
      </ThemedText>

      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: adult }} onPress={() => setAdult((v) => !v)} style={styles.checkRow}>
        <View style={[styles.box, { borderColor: adult ? ACCENT : theme.textSecondary, backgroundColor: adult ? ACCENT : 'transparent' }]}>
          {adult ? <Icon name="check" size={16} color="#fff" strokeWidth={3} /> : null}
        </View>
        <ThemedText style={{ flex: 1 }}>{t('account.adult')}</ThemedText>
      </Pressable>

      <Pressable accessibilityRole="button" disabled={!ready} onPress={() => void save()} style={[styles.primary, !ready && { opacity: 0.45 }]}>
        <ThemedText style={styles.primaryText}>{saving ? t('account.saving') : t('account.save')}</ThemedText>
      </Pressable>
    </View>
  );
}

function SignedIn() {
  const { t } = useTranslation();
  const profile = useAccount((s) => s.profile);
  const user = useAccount((s) => s.user);
  const signOut = useAccount((s) => s.signOut);
  const deleteAccount = useAccount((s) => s.deleteAccount);

  function confirmDelete() {
    Alert.alert(t('account.deleteTitle'), t('account.deleteBody'), [
      { text: t('account.cancel'), style: 'cancel' },
      {
        text: t('account.deleteConfirm'),
        style: 'destructive',
        onPress: () => {
          deleteAccount().catch(() => Alert.alert(t('account.deleteFailed')));
        },
      },
    ]);
  }

  return (
    <View style={styles.block}>
      <Section>
        <Row icon="user" label={t('account.nickname')} value={profile?.nickname ?? ''} divider={false} />
        <Row label={t('account.signedInAs')} value={user?.email ?? ''} />
      </Section>
      <Section>
        <Row icon="left" label={t('account.signOut')} divider={false} onPress={() => void signOut()} />
        <Row icon="close" label={t('account.deleteAccount')} onPress={confirmDelete} />
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: Spacing.three },
  head: { gap: Spacing.two },
  card: { borderRadius: 16, padding: Spacing.four, gap: Spacing.two },
  primary: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: ACCENT,
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  primaryText: { color: '#fff', fontWeight: '700' },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 52, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 48 },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
