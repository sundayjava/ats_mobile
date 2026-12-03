import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PlayerPhoto } from '@/components/match/player-photo';
import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { insertAds, SUMMARY_FEED_ADS } from '@/features/ads/placement';
import { openPlayer } from '@/features/player/open';
import type { FeedItem, PlayerRef } from '@/features/match/feed';
import { useTheme } from '@/hooks/use-theme';

const RED = '#dc2626';

/** Name, "crest Team · Position #number", an optional note, and the photo on the right. */
function PlayerBlock({ player, team, ring, note }: { player: PlayerRef; team: { id: number; name: string }; ring: string; note?: string | null }) {
  const { t } = useTranslation();
  return (
    <Pressable accessibilityRole="link" onPress={() => openPlayer(player.id)} style={styles.playerBlock}>
      <View style={{ flex: 1, gap: 4 }}>
        <ThemedText style={styles.playerName} themeColor={player.name ? 'text' : 'textSecondary'}>
          {player.name || t('match.unnamed')}
        </ThemedText>
        <View style={styles.teamLine}>
          <Crest id={team.id} size={16} />
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
            {team.name}
            {player.role ? ` · ${player.role}` : ''}
          </ThemedText>
        </View>
        {note ? (
          <ThemedText type="small" style={{ color: '#16a34a' }}>
            {note}
          </ThemedText>
        ) : null}
      </View>
      <PlayerPhoto id={player.id} name={player.name} size={52} radius={26} ring={ring} />
    </Pressable>
  );
}

/** The dark header VAR and missed penalties share: a tag, the title, the minute. */
function DarkHeader({ tag, title, minute }: { tag: string; title: string; minute: string }) {
  return (
    <View style={[styles.header, { backgroundColor: '#18181b' }]}>
      <View style={styles.tag}>
        <Text style={styles.tagText}>{tag}</Text>
      </View>
      <Text style={styles.headerTitle}>{title}</Text>
      <Text style={styles.headerMinute}>{minute}</Text>
    </View>
  );
}

function Sentence({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <ThemedText type="small" style={[styles.sentence, { borderTopColor: theme.backgroundSelected }]}>
      {children}
    </ThemedText>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return <View style={[styles.card, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>{children}</View>;
}

function FeedCard({ item, homeName, awayName }: { item: FeedItem; homeName: string; awayName: string }) {
  const { t } = useTranslation();
  const theme = useTheme();

  switch (item.kind) {
    case 'marker':
      return (
        <View style={styles.marker}>
          <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.markerText}>
            {item.label.toUpperCase()}
            {item.score ? `  ${item.score}` : ''}
          </ThemedText>
          <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
        </View>
      );

    case 'goal':
      return (
        <Card>
          <View style={[styles.header, { backgroundColor: RED }]}>
            <View style={styles.ball}>
              <Icon name="football" size={14} color="#18181b" solid />
            </View>
            <Text style={styles.headerTitle}>GOAL!</Text>
            <Text style={styles.headerMinute}>{item.minute}</Text>
          </View>
          <Text style={styles.scoreStrip}>
            {homeName}   {item.score}   {awayName}
          </Text>
          <View style={styles.body}>
            <PlayerBlock player={item.player} team={item.team} ring={RED} note={item.variant} />
            <Sentence>{item.sentence}</Sentence>
          </View>
        </Card>
      );

    case 'missedPenalty':
      return (
        <Card>
          <DarkHeader tag="PEN" title="PENALTY MISSED" minute={item.minute} />
          <View style={styles.body}>
            <PlayerBlock player={item.player} team={item.team} ring="#a1a1aa" />
            <Sentence>{item.sentence}</Sentence>
          </View>
        </Card>
      );

    case 'var':
      return (
        <Card>
          <DarkHeader tag="VAR" title={item.title.toUpperCase()} minute={item.minute} />
          <ThemedText type="small" style={styles.body}>
            {item.sentence}
          </ThemedText>
        </Card>
      );

    case 'card':
      return (
        <Card>
          <View style={[styles.cardHead, { borderBottomColor: theme.backgroundSelected }]}>
            <View style={styles.cardTitle}>
              <View style={[styles.cardMark, { backgroundColor: item.card === 'yellow' ? '#facc15' : RED }]} />
              <ThemedText type="smallBold">{(item.card === 'yellow' ? 'Yellow card' : item.card === 'red' ? 'Red card' : 'Second yellow card').toUpperCase()}</ThemedText>
            </View>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {item.minute}
            </ThemedText>
          </View>
          <View style={styles.body}>
            <PlayerBlock player={item.player} team={item.team} ring={item.card === 'yellow' ? '#facc15' : RED} />
            <Sentence>{item.sentence}</Sentence>
          </View>
        </Card>
      );

    case 'sub':
      // One compact row: a match has eight to ten of these, and full cards would bury the goals.
      return (
        <Card>
          <View style={styles.subRow}>
            <ThemedText type="smallBold" themeColor="textSecondary" style={{ width: 40 }}>
              {item.minute}
            </ThemedText>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText numberOfLines={1} style={{ color: '#16a34a' }}>
                ↑ {item.on.name || t('match.unnamed')}
              </ThemedText>
              <ThemedText type="small" numberOfLines={1} style={{ color: '#dc2626' }}>
                ↓ {item.off.name || t('match.unnamed')}
              </ThemedText>
            </View>
            <Crest id={item.team.id} size={20} />
          </View>
        </Card>
      );
  }
}

/** The match as a commentary feed, newest first: a card per goal, card, VAR review, substitution and missed penalty. */
export function SummaryFeed({ items, homeName, awayName }: { items: readonly FeedItem[]; homeName: string; awayName: string }) {
  const rows = insertAds(items, () => true, SUMMARY_FEED_ADS);
  return (
    <View style={styles.list}>
      {rows.map((row) => ('type' in row ? <ListAd key={row.key} /> : <FeedCard key={row.key} item={row} homeName={homeName} awayName={awayName} />))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  card: { borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  header: { alignItems: 'center', paddingVertical: 12, gap: 6 },
  headerTitle: { color: '#fff', fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  headerMinute: { color: '#fff', fontSize: 12, fontWeight: '700' },
  ball: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  tag: { borderWidth: 2, borderColor: '#fff', borderRadius: 3, paddingHorizontal: 6 },
  tagText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  scoreStrip: { backgroundColor: '#ef4444', color: '#fff', textAlign: 'center', fontSize: 12, fontWeight: '700', paddingVertical: 6 },
  body: { padding: Spacing.three },
  playerBlock: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.three },
  playerName: { fontSize: 15, fontWeight: '500' },
  teamLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sentence: { marginTop: Spacing.three, paddingTop: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth, lineHeight: 20 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  cardTitle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  cardMark: { width: 14, height: 20, borderRadius: 2 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: 8 },
  marker: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  rule: { flex: 1, height: StyleSheet.hairlineWidth },
  markerText: { letterSpacing: 0.5 },
});
