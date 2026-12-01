import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { IS_PRODUCTION } from '@/config/env';
import { Spacing } from '@/constants/theme';
import { useClub } from '@/features/club/store';
import { useLanguage } from '@/features/language/i18n';
import { LANGUAGES } from '@/features/language/languages';
import { Icon } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';

export default function MeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const choice = useLanguage((s) => s.choice);
  const clubs = useClub((s) => s.clubs);
  const followingText = clubs.length === 0 ? t('me.noClub') : clubs.length === 1 ? clubs[0]!.name : `${clubs[0]!.name} +${clubs.length - 1}`;
  const current =
    choice === 'system' ? t('me.languageSystem') : (LANGUAGES.find((l) => l.code === choice)?.name ?? '');

  return (
    <Screen title={t('tabs.me')}>
      <Link href="/onboarding" asChild>
        <Pressable accessibilityRole="button" style={styles.row}>
          <ThemedText>{t('me.following')}</ThemedText>
          <ThemedText themeColor="textSecondary">{followingText}</ThemedText>
        </Pressable>
      </Link>
      <Link href="/me/notifications" asChild>
        <Pressable accessibilityRole="button" style={styles.row}>
          <ThemedText>{t('alerts.title')}</ThemedText>
          <Icon name="right" size={20} color={theme.textSecondary} />
        </Pressable>
      </Link>
      <Link href="/me/language" asChild>
        <Pressable accessibilityRole="button" style={styles.row}>
          <ThemedText>{t('me.language')}</ThemedText>
          <ThemedText themeColor="textSecondary">{current}</ThemedText>
        </Pressable>
      </Link>
      {!IS_PRODUCTION && (
        <Link href="/me/diagnostics" asChild>
          <Pressable accessibilityRole="button" style={styles.row}>
            <ThemedText>Notification check</ThemedText>
            <ThemedText themeColor="textSecondary">Development only</ThemedText>
          </Pressable>
        </Link>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
});
