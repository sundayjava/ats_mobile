import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Switch } from 'react-native';

import { Crest } from '@/components/matches/crest';
import { Row, Section } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT } from '@/constants/theme';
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
  subs: { title: 'alerts.subs', hint: 'alerts.subsHint' },
  yellows: { title: 'alerts.yellows', hint: 'alerts.yellowsHint' },
};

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
  const breakingNews = useNotifyPrefs((s) => s.breakingNews);
  const setBreakingNews = useNotifyPrefs((s) => s.setBreakingNews);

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

  /** The switch at the end of a row. */
  const toggle = (label: string, value: boolean, onChange: (on: boolean) => void) => (
    <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: ACCENT }} thumbColor="#ffffff" />
  );

  return (
    <StackScreen title={t('alerts.title')}>
      {permission !== null && (
        <Section>
          <Row
            icon={allowed ? 'bell' : 'bellOff'}
            label={allowed ? t('alerts.on') : t('alerts.off')}
            divider={false}
            onPress={allowed ? undefined : () => void turnOn()}
            value={allowed ? undefined : permission === 'denied-final' ? t('alerts.openSettings') : t('alerts.turnOn')}
          />
        </Section>
      )}

      <Section title={t('alerts.whatTitle')} note={anyOn ? undefined : t('alerts.allOff')}>
        {ALERT_KINDS.map((kind, i) => (
          <Row
            key={kind}
            label={t(COPY[kind].title)}
            note={t(COPY[kind].hint)}
            divider={i > 0}
            trailing={toggle(t(COPY[kind].title), kinds[kind], (on) => setKind(kind, on))}
          />
        ))}
      </Section>

      <Section title={t('alerts.newsTitle')}>
        <Row
          label={t('alerts.breaking')}
          note={t('alerts.breakingHint')}
          divider={false}
          trailing={toggle(t('alerts.breaking'), breakingNews, setBreakingNews)}
        />
      </Section>

      <Section title={t('alerts.clubsTitle')} note={clubs.length === 0 ? t('alerts.noClubs') : t('alerts.clubsHint')}>
        {clubs.map((club, i) => (
          <Row
            key={club.id}
            leading={<Crest id={club.id} size={28} />}
            label={club.name}
            note={club.league.name}
            divider={i > 0}
            trailing={toggle(club.name, !mutedClubs.includes(club.id), (on) => setMuted(club.id, !on))}
          />
        ))}
      </Section>

      <ThemedText type="small" themeColor="textSecondary">
        {t('alerts.soundNote')}
      </ThemedText>
    </StackScreen>
  );
}
