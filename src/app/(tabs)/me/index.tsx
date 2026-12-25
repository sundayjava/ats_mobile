import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Row, Section } from '@/components/settings';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { IS_PRODUCTION } from '@/config/env';
import { Spacing } from '@/constants/theme';
import { privacyOptionsRequired, showPrivacyOptions } from '@/features/ads/consent';
import { useClub } from '@/features/club/store';
import { useLanguage } from '@/features/language/i18n';
import { LANGUAGES } from '@/features/language/languages';
import type { PermissionState } from '@/features/notifications/permission';
import { getPermissionState } from '@/features/notifications/setup';
import { useAccount } from '@/features/account/store';
import { useThemeChoice } from '@/features/theme/store';
import { openSitePage } from '@/lib/open-page';

/** Your settings, in groups: the clubs you follow, what you are told and in which language, and about the app. */
export default function MeScreen() {
  const { t } = useTranslation();
  const choice = useLanguage((s) => s.choice);
  const theme = useThemeChoice((s) => s.choice);
  const clubs = useClub((s) => s.clubs);
  const account = useAccount((s) => s);
  const [permission, setPermission] = useState<PermissionState | null>(null);
  // Where the law applies (Europe, the UK, Switzerland), the ad consent choice must be changeable from inside the app.
  const [adChoices, setAdChoices] = useState(false);

  // Read again each time the tab is shown: it may have been changed in the phone's own settings.
  useFocusEffect(
    useCallback(() => {
      getPermissionState()
        .then(setPermission)
        .catch(() => setPermission(null));
      void privacyOptionsRequired().then(setAdChoices);
    }, []),
  );

  const language = choice === 'system' ? t('me.languageSystem') : (LANGUAGES.find((l) => l.code === choice)?.name ?? '');
  const open = (path: string) => void openSitePage(path);

  return (
    <Screen title={t('tabs.me')}>
      <Section title={t('me.yourClubs')}>
        <Row
          icon="star"
          label={t('me.yourClubs')}
          value={clubs.length === 0 ? t('me.noClubs') : t('me.clubCount', { count: clubs.length })}
          divider={false}
          onPress={() => router.push('/me/clubs')}
        />
      </Section>

      <Section title={t('me.game')}>
        <Row icon="star" label={t('me.game')} value={t('me.gameBalance')} onPress={() => router.push('/me/game' as never)} />
        <Row icon="football" label={t('me.predict')} value={t('me.predictNote')} onPress={() => router.push('/me/predict' as never)} />
        <Row icon="star" label={t('me.quiz')} value={t('me.quizNote')} onPress={() => router.push('/me/quiz' as never)} />
        <Row icon="play" label={t('me.watch')} value={t('me.watchNote')} onPress={() => router.push('/me/watch' as never)} />
        <Row icon="table" label={t('me.leaderboard')} value={t('me.leaderboardNote')} divider={false} onPress={() => router.push('/me/leaderboard' as never)} />
      </Section>

      <Section title={t('account.title')}>
        <Row
          icon="user"
          label={t('me.account')}
          value={account.status === 'ready' && account.profile ? account.profile.nickname : t('me.accountSignedOut')}
          divider={false}
          onPress={() => router.push('/me/account' as never)}
        />
      </Section>

      <Section title={t('me.preferences')}>
        <Row
          icon="bell"
          label={t('alerts.title')}
          value={permission === null ? undefined : permission === 'granted' ? t('me.notificationsOn') : t('me.notificationsOff')}
          divider={false}
          onPress={() => router.push('/me/notifications')}
        />
        <Row icon="sun" label={t('me.appearance')} value={t(`me.theme_${theme}`)} onPress={() => router.push('/me/appearance')} />
        <Row icon="language" label={t('me.language')} value={language} onPress={() => router.push('/me/language')} />
      </Section>

      <Section title={t('me.about')}>
        <Row icon="info" label={t('me.aboutUs')} divider={false} onPress={() => router.push('/info/about' as never)} />
        <Row icon="globe" label={t('me.website')} value="alltimescores.com" onPress={() => open('')} />
        <Row icon="info" label={t('me.privacyPolicy')} onPress={() => router.push('/info/privacy' as never)} />
        {adChoices && <Row icon="info" label={t('me.privacy')} onPress={() => void showPrivacyOptions()} />}
        <Row icon="info" label={t('me.terms')} onPress={() => router.push('/info/terms' as never)} />
        <Row icon="info" label={t('me.contact')} onPress={() => router.push('/info/contact' as never)} />
        <Row label={t('me.version')} value={Constants.expoConfig?.version ?? ''} />
      </Section>

      {!IS_PRODUCTION && (
        <Section title="Development">
          <Row icon="bell" label="Notification check" divider={false} onPress={() => router.push('/me/diagnostics')} />
        </Section>
      )}

      <View style={styles.footer}>
        <ThemedText type="small" themeColor="textSecondary">
          AllTimeScores
        </ThemedText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { alignItems: 'center', paddingTop: Spacing.two },
});
