import { useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { embedUrl } from '@/features/highlights/links';

/** The address named as the one embedding the player; without one YouTube refuses with "configuration error". */
const REFERER = 'https://alltimescores.com/';

/**
 * Runs inside YouTube's own player page and tells the app when the player shows its error screen
 * ("video unavailable", "playback on other websites disabled"), so a video that cannot play is given up on quickly.
 */
const WATCH_FOR_ERROR = `
  (function () {
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      var error = document.querySelector('.ytp-error');
      if (error && error.offsetParent !== null) {
        window.ReactNativeWebView.postMessage('error');
        clearInterval(timer);
      } else if (tries > 40) {
        clearInterval(timer);
      }
    }, 500);
  })();
  true;
`;

/**
 * YouTube's own player page, played inline. Nothing is re-hosted or altered, so the view and any ads belong to
 * the channel. `muted` + no controls is the quiet loop used in a list; with sound and controls it is the full player.
 */
export function YouTubeEmbed({ videoId, muted, controls, onFail }: { videoId: string; muted: boolean; controls: boolean; onFail: () => void }) {
  const [ready, setReady] = useState(false);

  return (
    <View style={styles.fill}>
      <WebView
        source={{ uri: embedUrl(videoId, { muted, controls }), headers: { Referer: REFERER } }}
        style={[styles.fill, !ready && styles.hidden]}
        originWhitelist={['https://*']}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        setSupportMultipleWindows={false}
        allowsFullscreenVideo={false}
        injectedJavaScript={WATCH_FOR_ERROR}
        onLoadEnd={() => setReady(true)}
        onError={onFail}
        onHttpError={onFail}
        onMessage={(e: WebViewMessageEvent): void => {
          if (e.nativeEvent.data === 'error') onFail();
        }}
        // Links inside the player (the YouTube logo, "Watch on YouTube") are not followed: the app has its own button.
        onShouldStartLoadWithRequest={(request: { url: string }): boolean => request.url.startsWith('https://www.youtube.com/embed/') || request.url === 'about:blank'}
      />
    </View>
  );
}

const styles: { fill: ViewStyle; hidden: ViewStyle } = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#000' },
  hidden: { opacity: 0 },
});
