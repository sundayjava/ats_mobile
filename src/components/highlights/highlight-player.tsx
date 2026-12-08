import { Image } from 'expo-image';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { OpenOnYouTube } from '@/components/highlights/open-on-youtube';
import { YouTubeEmbed } from '@/components/highlights/youtube-embed';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { thumbnailUrl } from '@/features/highlights/links';

/**
 * A highlights video at full size, with sound and YouTube's own play controls, and a small icon to open it on YouTube.
 * If the player cannot play it (the owner limits it), the picture is shown with a plain message; the icon is the way out.
 */
export function HighlightPlayer({ videoId }: { videoId: string }) {
  const { t } = useTranslation();
  const { width: screen } = useWindowDimensions();
  const [failed, setFailed] = useState(false);
  const width = Math.min(screen, MaxContentWidth) - Spacing.three * 2;
  const height = Math.round((width * 9) / 16);

  return (
    <View style={[styles.box, { width, height }]}>
      {failed ? (
        <>
          <Image source={{ uri: thumbnailUrl(videoId) }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" />
          <View style={styles.shade}>
            <ThemedText style={styles.sorry}>{t('highlights.cannotPlay')}</ThemedText>
          </View>
        </>
      ) : (
        <YouTubeEmbed videoId={videoId} muted={false} controls onFail={() => setFailed(true)} />
      )}
      <OpenOnYouTube videoId={videoId} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#000', alignSelf: 'center' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  sorry: { color: '#fff', textAlign: 'center' },
});
