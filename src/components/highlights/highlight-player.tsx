import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, MaxContentWidth, Spacing } from '@/constants/theme';
import { thumbnailUrl, youtubeUrl } from '@/features/highlights/links';

/**
 * A highlights video, played by YouTube's own player inside the screen, with an "Open on YouTube" button under it.
 *
 * The player is YouTube's, unchanged, so every view and every ad belongs to the channel that made the video.
 * Some videos cannot be played here (the owner limits them in some countries, or the player refuses): the
 * picture is shown with a plain message instead, and the button is how to watch it.
 */
export function HighlightPlayer({ videoId }: { videoId: string }) {
  const { t } = useTranslation();
  const { width: screen } = useWindowDimensions();
  const [failed, setFailed] = useState(false);
  const width = Math.min(screen, MaxContentWidth) - Spacing.three * 2;
  const height = Math.round((width * 9) / 16);

  const open = useCallback(() => void Linking.openURL(youtubeUrl(videoId)).catch(() => undefined), [videoId]);

  return (
    <View style={styles.wrap}>
      {failed ? (
        <View style={[styles.box, { width, height }]}>
          <Image source={{ uri: thumbnailUrl(videoId) }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" />
          <View style={styles.shade}>
            <ThemedText style={styles.sorry}>{t('highlights.cannotPlay')}</ThemedText>
          </View>
        </View>
      ) : (
        <View style={[styles.box, { width, height }]}>
          <YoutubePlayer
            height={height}
            width={width}
            videoId={videoId}
            play={false}
            onError={() => setFailed(true)}
            webViewProps={{ allowsInlineMediaPlayback: true }}
          />
        </View>
      )}
      <Pressable accessibilityRole="link" accessibilityLabel={t('highlights.openYouTube')} onPress={open} style={styles.open}>
        <Icon name="play" size={20} color="#fff" solid />
        <ThemedText style={styles.openText}>{t('highlights.openYouTube')}</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  box: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#000', alignSelf: 'center' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  sorry: { color: '#fff', textAlign: 'center' },
  open: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two, minHeight: 48, borderRadius: 12, backgroundColor: ACCENT },
  openText: { color: '#fff', fontWeight: '700' },
});
