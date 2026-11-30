import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

export default function TablesScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('tabs.tables')} ads>
      <ThemedText themeColor="textSecondary">Coming in the next phase.</ThemedText>
    </Screen>
  );
}
