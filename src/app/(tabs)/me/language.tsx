import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icon';
import { Row, Section } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { ACCENT } from '@/constants/theme';
import { useLanguage } from '@/features/language/i18n';
import { LANGUAGES } from '@/features/language/languages';

/** Pick a language. Only English is available for now; the rest are listed so people can see what is planned. */
export default function LanguageScreen() {
  const { t } = useTranslation();
  const choice = useLanguage((s) => s.choice);
  const setChoice = useLanguage((s) => s.setChoice);

  const options = [{ code: 'system', name: t('me.languageSystem'), available: true }, ...LANGUAGES];

  return (
    <StackScreen title={t('me.language')}>
      <Section>
        {options.map((option, i) => (
          <Row
            key={option.code}
            label={option.name}
            value={option.available ? undefined : t('me.comingSoon')}
            disabled={!option.available}
            divider={i > 0}
            onPress={() => setChoice(option.code)}
            trailing={choice === option.code && option.available ? <Icon name="check" size={20} color={ACCENT} /> : <></>}
          />
        ))}
      </Section>
    </StackScreen>
  );
}
