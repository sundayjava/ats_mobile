import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { HighlightShimmer } from '@/components/highlights/highlight-shimmer';
import { OpenOnYouTube } from '@/components/highlights/open-on-youtube';
import { YouTubeEmbed } from '@/components/highlights/youtube-embed';
import { MaxContentWidth, Spacing } from '@/constants/theme';

/**
 * A highlights video at full size, with sound and YouTube's own play controls, and a small icon to open it on YouTube.
 * If the player cannot play it (the owner limits it), a quiet shimmer takes its place.
 */
export function HighlightPlayer({ videoId }: { videoId: string }) {
  const { width: screen } = useWindowDimensions();
  const [failed, setFailed] = useState(false);
  const width = Math.min(screen, MaxContentWidth) - Spacing.three * 2;
  const height = Math.round((width * 9) / 16);

  // A video the player refuses is swapped for a quiet placeholder: no message, no picture of a video that will not play.
  if (failed) return <HighlightShimmer />;

  return (
    <View style={[styles.box, { width, height }]}>
      <YouTubeEmbed videoId={videoId} muted={false} controls onFail={() => setFailed(true)} />
      <OpenOnYouTube videoId={videoId} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#000', alignSelf: 'center' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  sorry: { color: '#fff', textAlign: 'center' },
});
