import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icon';
import { Row, Section } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { ACCENT } from '@/constants/theme';
import { THEME_CHOICES, useThemeChoice } from '@/features/theme/store';

const ICON = { system: 'phone', light: 'sun', dark: 'moon' } as const;

/** Light, dark, or whatever the phone is set to: applied the moment it is chosen. */
export default function AppearanceScreen() {
  const { t } = useTranslation();
  const choice = useThemeChoice((s) => s.choice);
  const setChoice = useThemeChoice((s) => s.setChoice);

  return (
    <StackScreen title={t('me.appearance')}>
      <Section note={t('me.appearanceNote')}>
        {THEME_CHOICES.map((option, i) => (
          <Row
            key={option}
            icon={ICON[option]}
            label={t(`me.theme_${option}`)}
            divider={i > 0}
            onPress={() => setChoice(option)}
            trailing={choice === option ? <Icon name="check" size={20} color={ACCENT} /> : <></>}
          />
        ))}
      </Section>
    </StackScreen>
  );
}
