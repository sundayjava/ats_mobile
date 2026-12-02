import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Crest } from '@/components/matches/crest';
import { Row, Section } from '@/components/settings';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { IS_PRODUCTION } from '@/config/env';
import { Spacing } from '@/constants/theme';
import { useClub } from '@/features/club/store';
import { useLanguage } from '@/features/language/i18n';
import { LANGUAGES } from '@/features/language/languages';
import type { PermissionState } from '@/features/notifications/permission';
import { getPermissionState } from '@/features/notifications/setup';
import { useThemeChoice } from '@/features/theme/store';
import { openSitePage } from '@/lib/open-page';

/** Your settings, in groups: the clubs you follow, what you are told and in which language, and about the app. */
export default function MeScreen() {
  const { t } = useTranslation();
  const choice = useLanguage((s) => s.choice);
  const theme = useThemeChoice((s) => s.choice);
  const clubs = useClub((s) => s.clubs);
  const [permission, setPermission] = useState<PermissionState | null>(null);

  // Read again each time the tab is shown: it may have been changed in the phone's own settings.
  useFocusEffect(
    useCallback(() => {
      getPermissionState()
        .then(setPermission)
        .catch(() => setPermission(null));
    }, []),
  );

  const language = choice === 'system' ? t('me.languageSystem') : (LANGUAGES.find((l) => l.code === choice)?.name ?? '');
  const open = (path: string) => void openSitePage(path);

  return (
    <Screen title={t('tabs.me')}>
      <Section title={t('me.yourClubs')}>
        {clubs.map((club, i) => (
          <Row
            key={club.id}
            leading={<Crest id={club.id} size={28} />}
            label={club.name}
            note={club.league.name}
            divider={i > 0}
            onPress={() => router.push('/onboarding')}
          />
        ))}
        <Row icon="star" label={clubs.length === 0 ? t('matches.pickClubButton') : t('me.manageClubs')} divider={clubs.length > 0} onPress={() => router.push('/onboarding')} />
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
        <Row icon="info" label={t('me.aboutUs')} divider={false} onPress={() => open('/about')} />
        <Row icon="globe" label={t('me.website')} value="alltimescores.com" onPress={() => open('')} />
        <Row icon="info" label={t('me.privacyPolicy')} onPress={() => open('/privacy')} />
        <Row icon="info" label={t('me.terms')} onPress={() => open('/terms')} />
        <Row icon="info" label={t('me.contact')} onPress={() => open('/contact')} />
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
