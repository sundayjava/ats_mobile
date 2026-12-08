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
 * The address the player's page claims to come from. YouTube now refuses to play inside an embed that does not say who
 * is embedding it ("Video player configuration error", code 153), and the library's default page is its own
 * GitHub address, which many videos reject. The page is built here instead and declared to come from the website.
 */
const EMBED_ORIGIN = 'https://alltimescores.com';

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
  // What YouTube said went wrong ("embed_not_allowed", "150", "153"...), shown small under the message so a failure can be told apart.
  const [reason, setReason] = useState<string | null>(null);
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
            {reason ? <ThemedText style={styles.reason}>{reason}</ThemedText> : null}
          </View>
        </View>
      ) : (
        <View style={[styles.box, { width, height }]}>
          <YoutubePlayer
            height={height}
            width={width}
            videoId={videoId}
            play={false}
            useLocalHTML
            baseUrlOverride={EMBED_ORIGIN}
            // Fewer things on the picture: no "related videos", no big YouTube logo, no full-screen button.
            initialPlayerParams={{ modestbranding: true, rel: false, preventFullScreen: true }}
            onError={(error: string) => {
              setReason(error);
              setFailed(true);
            }}
            webViewProps={{ allowsInlineMediaPlayback: true, domStorageEnabled: true, javaScriptEnabled: true }}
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
  reason: { color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontSize: 11, marginTop: 6 },
  open: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two, minHeight: 48, borderRadius: 12, backgroundColor: ACCENT },
  openText: { color: '#fff', fontWeight: '700' },
});
