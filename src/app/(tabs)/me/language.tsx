import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/i18n';
import { LANGUAGES } from '@/features/language/languages';

/** Pick a language. Only English is available for now; the rest are listed so people can see what is planned. */
export default function LanguageScreen() {
  const { t } = useTranslation();
  const choice = useLanguage((s) => s.choice);
  const setChoice = useLanguage((s) => s.setChoice);

  const options = [
    { code: 'system', name: t('me.languageSystem'), available: true },
    ...LANGUAGES,
  ];

  return (
    <Screen title={t('me.language')}>
      {options.map((option) => (
        <Pressable
          key={option.code}
          accessibilityRole="radio"
          accessibilityState={{ selected: choice === option.code, disabled: !option.available }}
          disabled={!option.available}
          onPress={() => setChoice(option.code)}
          style={[styles.row, !option.available && styles.dim]}>
          <ThemedText>{option.name}</ThemedText>
          <ThemedText themeColor="textSecondary">
            {!option.available ? t('me.comingSoon') : choice === option.code ? '✓' : ''}
          </ThemedText>
        </Pressable>
      ))}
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
  dim: { opacity: 0.5 },
});
