import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

export default function NewsScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('tabs.news')} ads>
      <ThemedText themeColor="textSecondary">Coming in the next phase.</ThemedText>
    </Screen>
  );
}
