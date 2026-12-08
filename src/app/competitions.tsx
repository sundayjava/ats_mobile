import { CompetitionsView } from '@/components/explore/competitions-view';
import { StackScreen } from '@/components/stack-screen';
import { useTranslation } from 'react-i18next';

/** Every competition the app has a table for, opened from the menu. The same list sits in the Explore tab. */
export default function Competitions() {
  const { t } = useTranslation();
  return (
    <StackScreen title={t('explore.competitions')} scrollable={false}>
      <CompetitionsView />
    </StackScreen>
  );
}
