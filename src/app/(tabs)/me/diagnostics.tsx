import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT } from '@/constants/theme';
import { diagnoseNotifications, requestTestNotification, type Step } from '@/features/device/diagnose';
import { Icon } from '@/components/icon';

/**
 * Development builds only (see the Me tab): which step of the notification path works.
 */
export default function Diagnostics() {
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [busy, setBusy] = useState(true);
  // Bumped to run the check again.
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    void diagnoseNotifications().then((result) => {
      if (!alive) return;
      setSteps(result);
      setBusy(false);
    });
    return () => {
      alive = false;
    };
  }, [round]);

  const run = () => {
    setBusy(true);
    setSteps(null);
    setRound((n) => n + 1);
  };

  const sendTest = async () => {
    setBusy(true);
    const result = await requestTestNotification();
    setSteps((current) => [...(current ?? []), result]);
    setBusy(false);
  };

  return (
    <StackScreen title="Notification check">
      {steps === null && <ThemedText themeColor="textSecondary">Checking…</ThemedText>}
      {steps?.map((s, i) => (
        <View key={`${s.name}-${i}`} style={styles.step}>
          <View style={styles.stepTitle}>
            <Icon name={s.ok ? 'check' : 'close'} size={16} color={s.ok ? '#16a34a' : '#dc2626'} />
            <ThemedText type="smallBold" style={{ color: s.ok ? '#16a34a' : '#dc2626' }}>
              {s.name}
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary" selectable>
            {s.detail}
          </ThemedText>
        </View>
      ))}

      <Pressable accessibilityRole="button" disabled={busy} onPress={run} style={[styles.button, busy && { opacity: 0.5 }]}>
        <ThemedText style={styles.buttonText}>Check again</ThemedText>
      </Pressable>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => void sendTest()} style={[styles.button, busy && { opacity: 0.5 }]}>
        <ThemedText style={styles.buttonText}>Send me a test notification</ThemedText>
      </Pressable>
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  step: { gap: 2 },
  stepTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  button: { minHeight: 48, borderRadius: 12, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
});
