import { useLocalSearchParams } from 'expo-router';

import { InfoPageView } from '@/components/pages/info-page';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { pageFor } from '@/features/pages/pages';

/** An information page (about, privacy…) shown inside the app. */
export default function InfoScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const page = pageFor(slug);
  return page ? (
    <InfoPageView page={page} />
  ) : (
    <StackScreen title="AllTimeScores">
      <ThemedText>This page isn’t available.</ThemedText>
    </StackScreen>
  );
}
