import { Link } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useAccount } from '@/features/account/store';

/** A game screen that needs a signed-in player with a nickname: anyone else is sent to the account page. */
export function RequireAccount({ title, children, scrollable = true }: { title: string; children: ReactNode; scrollable?: boolean }) {
  const { t } = useTranslation();
  const status = useAccount((s) => s.status);
  const restore = useAccount((s) => s.restore);

  useEffect(() => {
    if (status === 'loading') void restore();
  }, [status, restore]);

  return (
    <StackScreen title={title} scrollable={scrollable}>
      {status === 'loading' ? (
        <Loading />
      ) : status === 'ready' ? (
        children
      ) : (
        <View style={styles.center}>
          <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
            {t('game.signInFirst')}
          </ThemedText>
          <Link href={'/me/account' as never} asChild>
            <Pressable accessibilityRole="button" style={styles.primary}>
              <ThemedText style={styles.primaryText}>{t('game.signIn')}</ThemedText>
            </Pressable>
          </Link>
        </View>
      )}
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  primary: { backgroundColor: ACCENT, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three, borderRadius: 999 },
  primaryText: { color: '#fff', fontWeight: '700' },
});
