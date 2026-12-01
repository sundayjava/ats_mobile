import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

import { ACCENT } from '@/constants/theme';

const SITE = 'https://www.alltimescores.com/en';

/**
 * Opens one of the website's pages inside the app (the phone's own in-app browser, with a Done button
 * back to where the person was), not out in a separate browser app. If that cannot open, the phone's browser does.
 */
export async function openSitePage(path: string): Promise<void> {
  const url = `${SITE}${path}`;
  try {
    await WebBrowser.openBrowserAsync(url, {
      controlsColor: ACCENT,
      toolbarColor: undefined,
      showTitle: true,
      enableBarCollapsing: true,
      createTask: false,
    });
  } catch {
    await Linking.openURL(url).catch(() => undefined);
  }
}
