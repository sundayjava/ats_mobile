import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useClub } from '@/features/club/store';
import { enableNotifications } from '@/features/notifications/enable';
import type { PermissionState } from '@/features/notifications/permission';
import { type AlertKind, ALERT_KINDS, useNotifyPrefs } from '@/features/notifications/prefs';
import { getPermissionState, openPhoneSettings } from '@/features/notifications/setup';

const COPY: Record<AlertKind, { title: string; hint: string }> = {
  goals: { title: 'alerts.goals', hint: 'alerts.goalsHint' },
  status: { title: 'alerts.statusKind', hint: 'alerts.statusHint' },
  cards: { title: 'alerts.cards', hint: 'alerts.cardsHint' },
  lineups: { title: 'alerts.lineups', hint: 'alerts.lineupsHint' },
};

/** One setting: its name and what it does on the left, the switch on the right. */
function Row({ title, hint, value, onChange }: { title: string; hint?: string; value: boolean; onChange: (on: boolean) => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <ThemedText>{title}</ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={title}
        trackColor={{ true: ACCENT }}
        thumbColor="#ffffff"
      />
    </View>
  );
}

/**
 * Choose what to be told about: each kind of alert, and each followed club.
 * Changing anything is saved on the phone and sent to the server in the
 * background (see the sync in the root layout): nothing here waits on the network.
 */
export default function NotificationSettings() {
  const { t } = useTranslation();
  const clubs = useClub((s) => s.clubs);
  const kinds = useNotifyPrefs((s) => s.kinds);
  const mutedClubs = useNotifyPrefs((s) => s.mutedClubs);
  const setKind = useNotifyPrefs((s) => s.setKind);
  const setMuted = useNotifyPrefs((s) => s.setMuted);

  const [permission, setPermission] = useState<PermissionState | null>(null);
  const refresh = useCallback(() => {
    void getPermissionState().then(setPermission);
  }, []);

  useEffect(() => {
    refresh();
    // Coming back from the phone's Settings: read it again.
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const allowed = permission === 'granted';
  const anyOn = ALERT_KINDS.some((kind) => kinds[kind]);

  const turnOn = async () => {
    const result = await enableNotifications();
    if (result === 'blocked') await openPhoneSettings();
    refresh();
  };

  return (
    <Screen title={t('alerts.title')}>
      {permission !== null && (
        <View style={styles.status}>
          <ThemedText type="smallBold" style={{ color: allowed ? '#16a34a' : '#dc2626' }}>
            {allowed ? t('alerts.on') : t('alerts.off')}
          </ThemedText>
          {!allowed && (
            <Pressable accessibilityRole="button" onPress={() => void turnOn()} style={styles.button}>
              <ThemedText style={styles.buttonText}>
                {permission === 'denied-final' ? t('alerts.openSettings') : t('alerts.turnOn')}
              </ThemedText>
            </Pressable>
          )}
        </View>
      )}

      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('alerts.whatTitle')}
      </ThemedText>
      {ALERT_KINDS.map((kind) => (
        <Row key={kind} title={t(COPY[kind].title)} hint={t(COPY[kind].hint)} value={kinds[kind]} onChange={(on) => setKind(kind, on)} />
      ))}
      {!anyOn && <ThemedText type="small" themeColor="textSecondary">{t('alerts.allOff')}</ThemedText>}

      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionGap}>
        {t('alerts.clubsTitle')}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {clubs.length === 0 ? t('alerts.noClubs') : t('alerts.clubsHint')}
      </ThemedText>
      {clubs.map((club) => (
        <Row key={club.id} title={club.name} hint={club.league.name} value={!mutedClubs.includes(club.id)} onChange={(on) => setMuted(club.id, !on)} />
      ))}

      <ThemedText type="small" themeColor="textSecondary" style={styles.sectionGap}>
        {t('alerts.soundNote')}
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { gap: Spacing.two, padding: Spacing.three, borderRadius: 12, backgroundColor: 'rgba(128,128,128,0.12)' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  rowText: { flex: 1 },
  sectionGap: { marginTop: Spacing.three },
  button: { minHeight: 44, borderRadius: 12, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
});
