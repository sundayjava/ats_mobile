import { useTranslation } from 'react-i18next';

import { HighlightsView } from '@/components/explore/highlights-view';
import { StackScreen } from '@/components/stack-screen';

/** The newest match highlights, opened from the menu. The same list sits in the Explore tab. */
export default function HighlightsScreen() {
  const { t } = useTranslation();
  return (
    <StackScreen title={t('highlights.title')} scrollable={false}>
      <HighlightsView />
    </StackScreen>
  );
}
