import { useCallback } from 'react';
import { Linking, Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icon';
import { youtubeUrl } from '@/features/highlights/links';

/** A small round icon that opens the video on YouTube, where the view and the ads count for the channel. */
export function OpenOnYouTube({ videoId }: { videoId: string }) {
  const { t } = useTranslation();
  const open = useCallback(() => void Linking.openURL(youtubeUrl(videoId)).catch(() => undefined), [videoId]);

  return (
    <Pressable accessibilityRole="link" accessibilityLabel={t('highlights.openYouTube')} onPress={open} hitSlop={8} style={styles.button}>
      <Icon name="external" size={18} color="#fff" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
});
