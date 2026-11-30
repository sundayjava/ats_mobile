import { Redirect } from 'expo-router';

/** The app's starting address has no screen of its own: it opens the Matches tab (or the club picker, see the tabs layout). */
export default function Index() {
  return <Redirect href="/matches" />;
}
