import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { thumbnailUrl } from '@/features/highlights/links';
import type { Highlight } from '@/features/highlights/types';
import { timeAgo } from '@/features/news/time';

/** One highlight in a list: YouTube's picture for it with a play mark, then its title and where it is from. */
export function HighlightCard({ highlight }: { highlight: Highlight }) {
  const ago = timeAgo(highlight.publishedAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${highlight.title}. ${highlight.channel}`}
      onPress={() => router.push({ pathname: '/highlight/[id]', params: { id: highlight.videoId, title: highlight.title, channel: highlight.channel } } as never)}
      style={styles.card}>
      <View style={styles.cover}>
        <Image source={{ uri: thumbnailUrl(highlight.videoId) }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" transition={150} />
        <View style={styles.play}>
          <Icon name="play" size={44} color="#fff" solid />
        </View>
      </View>
      <ThemedText type="headline" numberOfLines={2} style={styles.title}>
        {highlight.title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.meta}>
        {[highlight.channel, ago].filter(Boolean).join(' · ')}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, paddingVertical: Spacing.two },
  cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(128,128,128,0.15)' },
  play: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)' },
  title: { fontSize: 16, lineHeight: 22, marginTop: 4 },
  meta: { fontSize: 12 },
});
