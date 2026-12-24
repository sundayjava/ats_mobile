import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * One config for every build. `APP_VARIANT` picks the flavour, so a development
 * build and the real app install side by side on one phone and can't mix their
 * data or push tokens.
 *
 * Nothing secret lives here. The AdMob IDs below are Google's own TEST app IDs
 * until the real ones are set in the build environment (`ADMOB_ANDROID_APP_ID`,
 * `ADMOB_IOS_APP_ID`): ads shown with them are never billed, and testing with
 * real ones risks the AdMob account.
 */
const variant = process.env.APP_VARIANT ?? 'development';
const production = variant === 'production';
// Only the `development` EAS profile carries the developer client; test and store builds are the plain app.
// A local run (not on EAS) keeps it, so `npm run android` still opens the launcher.
const devClient = process.env.DEV_CLIENT === '1' || (!production && !process.env.EAS_BUILD);
const minify = process.env.ANDROID_MINIFY === '1';

const GOOGLE_TEST_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const GOOGLE_TEST_IOS_APP_ID = 'ca-app-pub-3940256099942544~1458002511';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  owner: 'alltimescores',
  name: production ? 'AllTimeScores' : 'AllTimeScores (Dev)',
  slug: 'ats-mobile',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'alltimescores',
  userInterfaceStyle: 'automatic',
  ios: {
    icon: './assets/images/icon.png',
    bundleIdentifier: production ? 'com.alltimescores.app' : 'com.alltimescores.app.dev',
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#000000',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    package: production ? 'com.alltimescores.app' : 'com.alltimescores.app.dev',
    // Firebase's file for this variant. Supplied by the build (EAS file variable)
    // or placed in the project root while developing; absent, push is simply off.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
  web: {
    // Phone only: no web build, and no server bundle (which cannot load the ads library).
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#000000',
        image: './assets/images/splash-icon.png',
        // The image holds the ATS mark alone (56% of its width), kept inside the circle Android 12+ crops the splash icon to.
        // The app's own splash (components/animated-splash.tsx) takes over from it with the name beside the mark.
        imageWidth: 300,
      },
    ],
    'expo-secure-store',
    // Google sign-in for the game account: Android's Credential Manager. The Android client comes from google-services.json (set above).
    'react-native-nitro-google-signin',
    'expo-localization',
    [
      'expo-notifications',
      {
        // The small white icon in the status bar and on each notification: the ATS wordmark, white on
        // transparent and filling its canvas (the launcher's version is padded for its own safe zone, which
        // made this one small and muddy). Black: Android lightens it by itself where the shade is dark, so the
        // logo reads black and white in both themes instead of being tinted pink.
        icon: './assets/images/notification-icon.png',
        color: '#000000',
        defaultChannel: 'general_v1',
        // No custom sound files: every notification uses the phone's own
        // notification sound, which each person already chose.
      },
    ],
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: process.env.ADMOB_ANDROID_APP_ID ?? GOOGLE_TEST_ANDROID_APP_ID,
        iosAppId: process.env.ADMOB_IOS_APP_ID ?? GOOGLE_TEST_IOS_APP_ID,
        // Ads are not requested until the person has answered the consent form
        // (see src/features/ads/consent.ts); this stops the SDK measuring before then.
        delayAppMeasurementInit: true,
        userTrackingUsageDescription:
          'Your data is used to show you ads that are more relevant to you, and to keep the app free.',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          // Development builds talk to a backend on the developer's own network
          // over plain HTTP. Real builds never do: HTTPS only.
          usesCleartextTraffic: !production,
          // Code shrinking (R8) makes the app markedly smaller and quicker to start, but the first attempt
          // crashed on launch, so it is OFF unless a build asks for it (ANDROID_MINIFY=1, the `preview-small`
          // EAS profile) to be tried on a phone. The rules below keep what is reached by name at run time.
          enableMinifyInReleaseBuilds: minify,
          enableShrinkResourcesInReleaseBuilds: minify,
          ...(minify
            ? {
                extraProguardRules: [
                  '-keep class expo.modules.** { *; }',
                  '-keep class com.google.android.gms.** { *; }',
                  '-keep class com.google.firebase.** { *; }',
                  '-keep class io.invertase.** { *; }',
                  '-keep class com.facebook.react.** { *; }',
                  '-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod',
                ].join('\n'),
              }
            : {}),
          // An APK (shared directly, not from Google Play) holds one copy of the native code per phone
          // family; setting ANDROID_ARCHS=arm64-v8a keeps only the one nearly every phone since 2017 uses,
          // about a third of the size. Play's own bundle is split per phone by Google, so it is left alone.
          ...(process.env.ANDROID_ARCHS ? { buildArchs: process.env.ANDROID_ARCHS.split(',') } : {}),
        },
      },
    ],
    // The developer menu and launcher: only in the development build. In a test (preview) build they add
    // size and slow the start of an app that is otherwise the real thing.
    ...(devClient ? ['expo-dev-client'] : []),
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    variant,
    // The mobile endpoints live under /api/v1 on the AllTimeScores backend.
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:4000/api/v1',
    eas: { projectId: '4f0803cc-a3ef-4153-8d12-05a71eac9ce2' },
  },
});
