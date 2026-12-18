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
 * The quiet list player shows the picture and nothing else: YouTube's title bar, big play button, gradients,
 * watermark, spinner and pause card are hidden before the page draws. (With controls on, the player is left as it is.)
 */
const HIDE_PLAYER_CHROME = `
  (function () {
    var css = '.ytp-chrome-top,.ytp-chrome-bottom,.ytp-gradient-top,.ytp-gradient-bottom,.ytp-large-play-button,.ytp-pause-overlay,.ytp-watermark,.ytp-spinner,.ytp-youtube-button,.ytp-cued-thumbnail-overlay,.ytp-ce-element,.ytp-paid-content-overlay,.ytp-show-cards-title{display:none!important}body,html{background:#000!important}';
    var add = function () {
      if (document.getElementById('ats-quiet')) return;
      var el = document.createElement('style');
      el.id = 'ats-quiet';
      el.textContent = css;
      (document.head || document.documentElement).appendChild(el);
    };
    add();
    new MutationObserver(add).observe(document.documentElement, { childList: true, subtree: true });
  })();
  true;
`;

/** Tells the app once a picture is actually moving, so nothing of the player is shown before that. */
const WATCH_FOR_PLAYING = `
  (function () {
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      var v = document.querySelector('video');
      if (v && !v.paused && v.currentTime > 0.1) {
        window.ReactNativeWebView.postMessage('playing');
        clearInterval(timer);
      } else if (tries > 160) {
        clearInterval(timer);
      }
    }, 250);
  })();
  true;
`;

/**
 * YouTube's own player page, played inline. Nothing is re-hosted or altered, so the view and any ads belong to
 * the channel. `muted` + no controls is the quiet loop used in a list; with sound and controls it is the full player.
 */
export function YouTubeEmbed({ videoId, muted, controls, onFail }: { videoId: string; muted: boolean; controls: boolean; onFail: () => void }) {
  // With controls (the full player) the page is shown as soon as it has loaded. The quiet list player stays
  // invisible, the card's picture showing instead, until the video is really playing, so no YouTube button,
  // title or spinner ever flashes up before it.
  const [ready, setReady] = useState(false);

  return (
    <View style={styles.fill}>
      <WebView
        source={{ uri: embedUrl(videoId, { muted, controls }), headers: { Referer: REFERER } }}
        style={[styles.fill, !ready && styles.hidden]}
        pointerEvents={controls ? 'auto' : 'none'}
        originWhitelist={['https://*']}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        setSupportMultipleWindows={false}
        allowsFullscreenVideo={false}
        injectedJavaScriptBeforeContentLoaded={controls ? undefined : HIDE_PLAYER_CHROME}
        injectedJavaScript={controls ? WATCH_FOR_ERROR : WATCH_FOR_ERROR + WATCH_FOR_PLAYING}
        onLoadEnd={() => controls && setReady(true)}
        onError={onFail}
        onHttpError={onFail}
        onMessage={(e: WebViewMessageEvent): void => {
          if (e.nativeEvent.data === 'error') onFail();
          else if (e.nativeEvent.data === 'playing') setReady(true);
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
