import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CustomPlayerForm } from '@/components/xi/custom-player-form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, Spacing } from '@/constants/theme';
import type { Club } from '@/features/club/store';
import { type PlayerHit, playerPhoto, type SquadPlayer, usePlayerSearch, useSquad } from '@/features/xi/api';
import type { BoardPlayer } from '@/features/xi/lib/board';
import { MAX_PLAYERS } from '@/features/xi/lib/board';
import { type Role, ROLE_LABEL, roleOf } from '@/features/xi/lib/formations';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from '@/components/icon';

interface Row {
  id: number;
  name: string;
  detail: string;
  position: string;
  number: number | null;
}

const ROLES: Role[] = ['GK', 'DEF', 'MID', 'ATT'];

/**
 * Where the players are chosen from, as a sheet over the pitch: the followed clubs'
 * squads to start, and a search that finds any player from any club. It stays open
 * while players are added, and when the XI is full it says so and lets players be
 * taken off, because a full pitch can't be added to.
 */
export function PlayerPicker({
  visible,
  clubs,
  onBoard,
  pitch,
  target,
  onAdd,
  onRemove,
  onClose,
}: {
  visible: boolean;
  clubs: readonly Club[];
  onBoard: ReadonlySet<number>;
  pitch: readonly { id: number; name: string }[];
  /** An empty spot that was tapped: the position the player is wanted for. */
  target: Role | null;
  onAdd: (player: BoardPlayer) => void;
  onRemove: (id: number) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const full = onBoard.size >= MAX_PLAYERS;
  const [making, setMaking] = useState(false);

  const [text, setText] = useState('');
  const term = useDebounced(text.trim(), 300);
  const searching = term.length >= 3;
  const [chosenClub, setChosenClub] = useState<number | null>(null);
  const clubId = chosenClub ?? clubs[0]?.id ?? null;

  const squad = useSquad(searching ? null : clubId);
  const hits = usePlayerSearch(term);

  const rows = useMemo<Row[]>(() => {
    if (searching) {
      return (hits.data ?? []).map((h: PlayerHit) => ({
        id: h.id,
        name: h.name,
        detail: [h.displayName !== h.name ? h.displayName : null, h.position, h.nationality].filter(Boolean).join(' · '),
        position: h.position,
        number: h.number,
      }));
    }
    const players = [...(squad.data ?? [])].sort((a: SquadPlayer, b: SquadPlayer) => {
      // The position the tapped spot wants comes first, then the usual order.
      const order = target ? [target, ...ROLES.filter((r) => r !== target)] : ROLES;
      return order.indexOf(roleOf(a.position)) - order.indexOf(roleOf(b.position)) || (a.number ?? 999) - (b.number ?? 999);
    });
    return players.map((p) => ({ id: p.id, name: p.name, detail: ROLE_LABEL[roleOf(p.position)], position: p.position, number: p.number }));
  }, [searching, hits.data, squad.data, target]);

  const pick = (row: Row) =>
    onAdd({ id: row.id, name: row.name, number: row.number, position: row.position, clubId: searching ? null : clubId ?? undefined });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ThemedView style={styles.root}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.bar}>
            <ThemedText type="smallBold" style={{ flex: 1 }}>
              {t('xi.addPlayers')} · {onBoard.size}/{MAX_PLAYERS}
            </ThemedText>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.done}>
              <ThemedText style={styles.doneText}>{t('xi.done')}</ThemedText>
            </Pressable>
          </View>

          {full ? (
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="smallBold">{t('xi.fullTitle')}</ThemedText>
              <ThemedText themeColor="textSecondary">{t('xi.fullBody')}</ThemedText>
              {pitch.map((p) => (
                <View key={p.id} style={styles.fullRow}>
                  <ThemedText style={{ flex: 1 }} numberOfLines={1}>
                    {p.name}
                  </ThemedText>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${p.name}`} onPress={() => onRemove(p.id)} style={styles.removeButton}>
                    <Icon name="close" size={18} color="#fff" strokeWidth={3} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <>
              <Pressable accessibilityRole="button" onPress={() => setMaking(true)} style={styles.own}>
                <View style={styles.ownRow}>
                  <Icon name="camera" size={20} color={ACCENT} />
                  <ThemedText style={{ color: ACCENT, fontWeight: '600' }}>{t('xi.addOwn')}</ThemedText>
                </View>
              </Pressable>

              {target && <ThemedText style={{ color: ACCENT }}>{t('xi.choosingFor', { role: ROLE_LABEL[target].toLowerCase() })}</ThemedText>}

              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={t('xi.search')}
                placeholderTextColor={theme.textSecondary}
                accessibilityLabel={t('xi.search')}
                autoCorrect={false}
                autoCapitalize="none"
                style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
              />

              {!searching && clubs.length > 1 && (
                <FlatList showsVerticalScrollIndicator={false}
                  horizontal
                  data={clubs}
                  keyExtractor={(c) => String(c.id)}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: Spacing.two }}
                  style={{ flexGrow: 0 }}
                  renderItem={({ item }) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: item.id === clubId }}
                      onPress={() => setChosenClub(item.id)}
                      style={[styles.chip, { backgroundColor: item.id === clubId ? ACCENT : theme.backgroundElement }]}>
                      <ThemedText type="smallBold" style={{ color: item.id === clubId ? '#fff' : theme.text }}>
                        {item.name}
                      </ThemedText>
                    </Pressable>
                  )}
                />
              )}

              {text.trim().length > 0 && !searching && <ThemedText themeColor="textSecondary">{t('xi.typeMore')}</ThemedText>}
              {searching && hits.isPending && <ThemedText themeColor="textSecondary">{t('onboarding.searching')}</ThemedText>}
              {searching && hits.isError && <ThemedText themeColor="textSecondary">{t('onboarding.searchError')}</ThemedText>}
              {searching && hits.isSuccess && rows.length === 0 && <ThemedText themeColor="textSecondary">{t('xi.noPlayer', { term })}</ThemedText>}
              {!searching && clubs.length === 0 && <ThemedText themeColor="textSecondary">{t('xi.noClub')}</ThemedText>}
              {!searching && squad.isError && (
                <View style={{ gap: Spacing.one }}>
                  <ThemedText themeColor="textSecondary">{t('xi.squadError')}</ThemedText>
                  <Pressable accessibilityRole="button" onPress={() => void squad.refetch()} style={{ minHeight: 44, justifyContent: 'center' }}>
                    <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
                  </Pressable>
                </View>
              )}

              <FlatList showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
                data={rows}
                extraData={onBoard}
                keyExtractor={(r) => String(r.id)}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const added = onBoard.has(item.id);
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={added ? `${item.name} is on the pitch` : `Add ${item.name}`}
                      disabled={added}
                      onPress={() => pick(item)}
                      style={[styles.row, added && { opacity: 0.45 }]}>
                      <Image source={{ uri: playerPhoto(item.id) }} style={styles.photo} contentFit="cover" contentPosition="top" cachePolicy="disk" />
                      <View style={{ flex: 1 }}>
                        <ThemedText numberOfLines={1}>{item.name}</ThemedText>
                        {item.detail ? (
                          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                            {item.detail}
                          </ThemedText>
                        ) : null}
                      </View>
                      {item.number !== null && (
                        <ThemedText type="small" themeColor="textSecondary">
                          #{item.number}
                        </ThemedText>
                      )}
                      <View style={{ width: 24, alignItems: 'center' }}>
                        <Icon name={added ? 'check' : 'plus'} size={20} color={ACCENT} strokeWidth={2.5} />
                      </View>
                    </Pressable>
                  );
                }}
              />
            </>
          )}
        </SafeAreaView>
      </ThemedView>

      <CustomPlayerForm
        visible={making}
        taken={onBoard}
        suggestedRole={target}
        onAdd={(player) => {
          setMaking(false);
          onAdd(player);
        }}
        onClose={() => setMaking(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, padding: Spacing.three, gap: Spacing.three },
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  done: { minHeight: 44, paddingHorizontal: Spacing.four, borderRadius: 12, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  doneText: { color: '#fff', fontWeight: '700' },
  own: { minHeight: 44, justifyContent: 'center' },
  ownRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  input: { minHeight: 48, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 },
  chip: { minHeight: 36, borderRadius: 18, paddingHorizontal: Spacing.three, alignItems: 'center', justifyContent: 'center' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  photo: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(128,128,128,0.2)' },
  fullRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  removeButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#dc2626', alignItems: 'center', justifyContent: 'center' },
});
