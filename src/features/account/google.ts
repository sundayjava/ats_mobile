import { GoogleOneTapSignIn, isNoSavedCredentialFoundResponse, isSuccessResponse } from 'react-native-nitro-google-signin';

/** The reasons a sign-in did not give an id token. */
export type GoogleFailure = 'cancelled' | 'unavailable';

export type GoogleResult = { idToken: string } | { failure: GoogleFailure };

let configured = false;

/**
 * Opens Google's account chooser and returns the Google id token for the backend to check.
 * The web client is found in google-services.json (the same project as push), unless EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is set.
 */
export async function signInWithGoogle(): Promise<GoogleResult> {
  try {
    if (!configured) {
      GoogleOneTapSignIn.configure({ webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || 'autoDetect' });
      configured = true;
    }
    await GoogleOneTapSignIn.checkPlayServices();

    let response = await GoogleOneTapSignIn.signIn();
    // A phone that has not used this app with Google before has nothing saved: offer the accounts on it.
    if (isNoSavedCredentialFoundResponse(response)) response = await GoogleOneTapSignIn.createAccount();
    if (isNoSavedCredentialFoundResponse(response)) response = await GoogleOneTapSignIn.presentExplicitSignIn();

    if (isSuccessResponse(response) && response.data.idToken) return { idToken: response.data.idToken };
    return { failure: 'cancelled' };
  } catch (error) {
    // Development builds only: the player sees a friendly line, the developer sees the real reason.
    if (__DEV__) console.warn('[google] sign-in failed', error);
    const text = error instanceof Error ? `${error.name} ${error.message}`.toLowerCase() : '';
    return { failure: text.includes('cancel') ? 'cancelled' : 'unavailable' };
  }
}

export async function signOutOfGoogle(): Promise<void> {
  try {
    await GoogleOneTapSignIn.signOut();
  } catch {
    // Nothing to sign out of.
  }
}
