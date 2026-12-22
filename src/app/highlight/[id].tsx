import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { HighlightPlayer } from '@/components/highlights/highlight-player';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';

/** One highlight: the video, who made it, and the way to watch it on YouTube. */
export default function HighlightScreen() {
  const { t } = useTranslation();
  const { id, title, channel } = useLocalSearchParams<{ id: string; title?: string; channel?: string }>();

  return (
    <StackScreen title={t('highlights.title')}>
      <HighlightPlayer videoId={String(id)} />
      <View style={styles.text}>
        {title ? (
          <ThemedText type="headline" style={styles.title}>
            {title}
          </ThemedText>
        ) : null}
        {channel ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t('highlights.from', { channel })}
          </ThemedText>
        ) : null}
      </View>
      <ListAd />
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  text: { gap: Spacing.one },
  title: { fontSize: 20, lineHeight: 26 },
});
