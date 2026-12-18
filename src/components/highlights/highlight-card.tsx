import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useEffect, useState } from 'react';
import { useNavigation } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { OpenOnYouTube } from '@/components/highlights/open-on-youtube';
import { YouTubeEmbed } from '@/components/highlights/youtube-embed';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { thumbnailUrl } from '@/features/highlights/links';
import type { Highlight } from '@/features/highlights/types';
import { timeAgo } from '@/features/news/time';

/**
 * One highlight in a list. Its picture is shown with a play mark; while it is the one on screen (`active`) it plays
 * quietly in place, muted and looping, like a social feed. Tapping it opens the full player with sound.
 */
function HighlightCardBase({ highlight, active }: { highlight: Highlight; active: boolean }) {
  const ago = timeAgo(highlight.publishedAt);
  const [failed, setFailed] = useState(false);
  // Opening the video stops the one in the list at once: the list is frozen the moment the full screen covers it,
  // and a frozen screen cannot run an update. Coming back clears it.
  const [left, setLeft] = useState(false);
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('focus', () => setLeft(false)), [navigation]);
  const playing = active && !failed && !left;

  return (
    <View style={styles.card}>
      <View style={styles.cover}>
        <Image source={{ uri: thumbnailUrl(highlight.videoId) }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" priority="low" recyclingKey={highlight.videoId} transition={100} />
        {playing && <YouTubeEmbed videoId={highlight.videoId} muted controls={false} onFail={() => setFailed(true)} />}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${highlight.title}. ${highlight.channel}`}
          onPress={() => {
            setLeft(true);
            router.push({ pathname: '/highlight/[id]', params: { id: highlight.videoId, title: highlight.title, channel: highlight.channel } } as never);
          }}
          style={[styles.play, playing && styles.playing]}>
          {!playing && <Icon name="play" size={44} color="#fff" solid />}
        </Pressable>
        <OpenOnYouTube videoId={highlight.videoId} />
      </View>
      <ThemedText type="headline" numberOfLines={2} style={styles.title}>
        {highlight.title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.meta}>
        {[highlight.channel, ago].filter(Boolean).join(' · ')}
      </ThemedText>
    </View>
  );
}

/** `memo`: a list redraw (the playing card changing) leaves every other card alone. */
export const HighlightCard = memo(HighlightCardBase);

const styles = StyleSheet.create({
  card: { gap: 4, paddingVertical: Spacing.two },
  cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(128,128,128,0.15)' },
  play: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)' },
  playing: { backgroundColor: 'transparent' },
  title: { fontSize: 16, lineHeight: 22, marginTop: 4 },
  meta: { fontSize: 11 },
});
