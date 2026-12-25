import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Crest } from '@/components/matches/crest';
import { Row, Section } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { MAX_FOLLOWED, useClub } from '@/features/club/store';
import { useTheme } from '@/hooks/use-theme';

/** The clubs you follow: open one, choose which is your main club, stop following one, or add more. */
export default function ClubsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const clubs = useClub((s) => s.clubs);
  const unfollow = useClub((s) => s.unfollow);
  const makePrimary = useClub((s) => s.makePrimary);
  const full = clubs.length >= MAX_FOLLOWED;

  return (
    <StackScreen title={t('me.yourClubs')}>
      {clubs.length === 0 ? (
        <ThemedText themeColor="textSecondary">{t('matches.followClubs')}</ThemedText>
      ) : (
        <Section note={t('me.clubsNote', { max: MAX_FOLLOWED })}>
          {clubs.map((club, i) => (
            <View key={club.id} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={club.name}
                onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(club.id), league: String(club.league.id) } })}
                style={styles.main}
              >
                <Crest id={club.id} size={32} />
                <View style={{ flex: 1 }}>
                  <ThemedText numberOfLines={1}>{club.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {i === 0 ? `${t('me.mainClub')} · ${club.league.name}` : club.league.name}
                  </ThemedText>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: i === 0, disabled: i === 0 }}
                accessibilityLabel={i === 0 ? t('me.mainClub') : t('me.makeMain', { name: club.name })}
                disabled={i === 0}
                onPress={() => makePrimary(club.id)}
                hitSlop={4}
                style={styles.action}
              >
                <Icon name="star" size={22} color={i === 0 ? ACCENT : theme.textSecondary} solid={i === 0} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('me.unfollow', { name: club.name })}
                onPress={() => unfollow(club.id)}
                hitSlop={4}
                style={styles.action}
              >
                <Icon name="close" size={22} color={theme.textSecondary} />
              </Pressable>
            </View>
          ))}
        </Section>
      )}

      <Section note={full ? t('team.limit') : undefined}>
        <Row
          icon="plus"
          label={clubs.length === 0 ? t('matches.pickClubButton') : t('me.addClubs')}
          divider={false}
          disabled={full}
          onPress={() => router.push('/onboarding')}
        />
      </Section>

      <ListAd />
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.three, paddingRight: Spacing.one },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 64 },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
