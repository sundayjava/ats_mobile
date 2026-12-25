import { Image } from 'expo-image';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, FlatList, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icons/data';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { PIECES, THUMBS } from './art/layers.generated';
import { CATALOG, type ShopGroup as PieceGroup, type ShopPiece as Piece } from './outfits';
import { RefereeFace } from './referee';
import { formatDollars } from './litter';
import { type BuyResult, canBuy, useGame } from './store';

const GROUPS: PieceGroup[] = ['Pitch', 'Structure', 'Technology', 'Atmosphere', 'Outside', 'Referee'];
const TAB_ICON: Record<PieceGroup, IconName> = {
  Pitch: 'football',
  Structure: 'table',
  Technology: 'tv',
  Atmosphere: 'users',
  Outside: 'globe',
  Referee: 'user',
};
/** Each category has its own colour: the card's picture sits on a soft wash of it. */
const TINT: Record<PieceGroup, [string, string]> = {
  Pitch: ['#dff3e2', '#a9dbb2'],
  Structure: ['#e1ebf7', '#b4cae6'],
  Technology: ['#e8e4fb', '#c4bcf2'],
  Atmosphere: ['#fdebd3', '#f7c88f'],
  Outside: ['#d9f2ef', '#a6dcd6'],
  Referee: ['#fde3ee', '#f3b3cf'],
};

/** A small gold coin with a dollar sign. */
function Coin({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="coin" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffe27a" />
          <Stop offset="1" stopColor="#e09a00" />
        </LinearGradient>
      </Defs>
      <Circle cx="12" cy="12" r="11" fill="url(#coin)" stroke="#b87500" strokeWidth="1.2" />
      <Circle cx="12" cy="12" r="8" fill="none" stroke="#b87500" strokeWidth="0.8" opacity="0.5" />
      <SvgText x="12" y="16.5" fontSize="12" fontWeight="bold" fill="#8a5a00" textAnchor="middle">
        $
      </SvgText>
    </Svg>
  );
}

function Panel({ group }: { group: PieceGroup }) {
  const [top, bottom] = TINT[group];
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={`p-${group}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#p-${group})`} />
    </Svg>
  );
}

interface CardProps {
  piece: Piece;
  state: BuyResult;
  missing: string;
  short: number;
  onBuy: (piece: Piece) => void | Promise<void>;
  worn: boolean;
  onWear: (piece: Piece) => void;
}

const Card = memo(function Card({ piece, state, missing, short, onBuy, worn, onWear }: CardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const thumb = THUMBS[piece.id];
  const kit = piece.group === 'Referee';
  const [pop] = useState(() => new Animated.Value(1));
  const wasOwned = useRef(state === 'owned');

  // A little bounce when the piece has just been bought.
  useEffect(() => {
    if (state === 'owned' && !wasOwned.current) {
      Animated.sequence([
        Animated.spring(pop, { toValue: 1.07, useNativeDriver: true, speed: 30 }),
        Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 20 }),
      ]).start();
    }
    wasOwned.current = state === 'owned';
  }, [state, pop]);

  const locked = state === 'needs';
  return (
    <Animated.View style={[styles.cardWrap, { transform: [{ scale: pop }] }]}>
      <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: state === 'owned' ? '#16a34a' : theme.backgroundSelected }]}>
        <View style={styles.panel}>
          <Panel group={piece.group} />
          {kit ? <RefereeFace outfit={piece.id} mood={state === 'owned' ? 'cheer' : 'idle'} size={96} /> : null}
          {thumb ? <Image source={thumb.source} contentFit="contain" style={[styles.thumb, locked && { opacity: 0.45 }]} /> : null}
          {state === 'owned' ? (
            <View style={[styles.badge, { backgroundColor: '#16a34a' }]}>
              <Icon name="check" size={12} color="#fff" strokeWidth={3} />
              <ThemedText style={styles.badgeText}>{t('game.built')}</ThemedText>
            </View>
          ) : locked ? (
            <View style={[styles.badge, { backgroundColor: 'rgba(20,23,27,0.78)' }]}>
              <ThemedText style={styles.badgeText}>{t('game.locked')}</ThemedText>
            </View>
          ) : null}
        </View>
        <View style={styles.info}>
          <ThemedText style={styles.name} numberOfLines={2}>
            {piece.name}
          </ThemedText>
          {state === 'owned' && kit ? (
            <Pressable
              accessibilityRole="button"
              disabled={worn}
              onPress={() => onWear(piece)}
              style={[styles.button, { backgroundColor: worn ? 'rgba(22,163,74,0.14)' : ACCENT }]}
            >
              <ThemedText style={{ color: worn ? '#16a34a' : '#fff', fontWeight: '700' }}>{t(worn ? 'game.wearing' : 'game.wear')}</ThemedText>
            </Pressable>
          ) : state === 'owned' ? (
            <View style={[styles.button, { backgroundColor: 'rgba(22,163,74,0.14)' }]}>
              <ThemedText style={{ color: '#16a34a', fontWeight: '700' }}>{t('game.inYourStadium')}</ThemedText>
            </View>
          ) : locked ? (
            <View style={[styles.button, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontWeight: '600' }}>
                {t('game.needs', { name: missing })}
              </ThemedText>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('game.buy')} ${piece.name}, ${formatDollars(piece.cost)}`}
              accessibilityState={{ disabled: state !== 'ok' }}
              disabled={state !== 'ok'}
              onPress={() => onBuy(piece)}
              style={({ pressed }) => [styles.button, { backgroundColor: state === 'ok' ? ACCENT : theme.backgroundSelected, opacity: pressed ? 0.85 : 1 }]}
            >
              <Coin size={16} />
              <ThemedText style={{ fontWeight: '800', color: state === 'ok' ? '#fff' : theme.textSecondary }}>
                {formatDollars(piece.cost).replace('$', '')}
              </ThemedText>
            </Pressable>
          )}
          {state === 'poor' ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.short}>
              {t('game.needMore', { amount: formatDollars(short) })}
            </ThemedText>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
});

/** The stadium shop: categories as tabs, every piece as a card with its picture, price and what it needs first. */
export function Shop({ visible, onClose, onBought }: { visible: boolean; onClose: () => void; onBought?: (name: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const balance = useGame((s) => s.balance);
  const owned = useGame((s) => s.owned);
  const buy = useGame((s) => s.buy);
  const outfit = useGame((s) => s.outfit);
  const wear = useGame((s) => s.wear);
  const [tab, setTab] = useState<PieceGroup>('Pitch');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        GROUPS.map((g) => {
          const all = CATALOG.filter((p) => p.group === g);
          return [g, { done: all.filter((p) => owned.includes(p.id)).length, total: all.length }];
        }),
      ) as Record<PieceGroup, { done: number; total: number }>,
    [owned],
  );

  // What you can buy now comes first, cheapest first; then what you are saving for; then what is locked; what you have is last.
  const cards = useMemo(() => {
    const rank: Record<BuyResult, number> = { fined: 0, ok: 0, poor: 1, needs: 2, owned: 3, unknown: 4, network: 4, error: 4 };
    return CATALOG.filter((p) => p.group === tab)
      .map((piece) => ({ piece, state: canBuy(piece.id, owned, balance) }))
      .sort((a, b) => rank[a.state] - rank[b.state] || a.piece.cost - b.piece.cost);
  }, [tab, owned, balance]);

  const [problem, setProblem] = useState(false);
  const press = async (piece: Piece) => {
    const result = await buy(piece.id);
    if (result === 'fined') {
      setProblem(true);
      setToast(t('game.payFineFirst'));
    } else if (result === 'ok') {
      setProblem(false);
      setToast(t('game.bought', { name: piece.name }));
      onBought?.(piece.name);
    }
  };
  // The server turned a purchase down after it was shown as bought: say why.
  useEffect(
    () =>
      useGame.subscribe((state, prev) => {
        if (!state.problem || state.problem === prev.problem) return;
        setProblem(true);
        setToast(t(state.problem.kind === 'network' ? 'game.noConnection' : state.problem.kind === 'poor' ? 'game.notEnough' : 'game.buyFailed'));
      }),
    [t],
  );

  const built = PIECES.filter((p) => owned.includes(p.id)).length;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={styles.bar}>
            <ThemedText type="subtitle" style={{ flex: 1, fontSize: 26, lineHeight: 32 }}>
              {t('game.shop')}
            </ThemedText>
            <View style={[styles.balance, { backgroundColor: theme.backgroundElement }]}>
              <Coin size={20} />
              <ThemedText style={{ fontWeight: '800' }}>{formatDollars(balance).replace('$', '')}</ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('game.close')}
              onPress={onClose}
              hitSlop={10}
              style={[styles.close, { backgroundColor: theme.backgroundElement }]}
            >
              <Icon name="close" size={20} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.progress}>
            <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
              <View style={[styles.fill, { width: `${Math.round((built / PIECES.length) * 100)}%` }]} />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {t('game.builtCount', { done: built, total: PIECES.length })}
            </ThemedText>
          </View>

          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
              {GROUPS.map((g) => {
                const active = g === tab;
                return (
                  <Pressable
                    key={g}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => setTab(g)}
                    style={[styles.tab, { backgroundColor: active ? ACCENT : theme.backgroundElement }]}
                  >
                    <Icon name={TAB_ICON[g]} size={18} color={active ? '#fff' : theme.text} />
                    <ThemedText style={{ fontWeight: '700', color: active ? '#fff' : theme.text }}>{t(`game.tab_${g}`)}</ThemedText>
                    <ThemedText type="small" style={{ fontWeight: '700', color: active ? 'rgba(255,255,255,0.85)' : theme.textSecondary }}>
                      {counts[g].done}/{counts[g].total}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <FlatList
            key={tab}
            data={cards}
            keyExtractor={(c) => c.piece.id}
            numColumns={2}
            columnWrapperStyle={{ gap: Spacing.two }}
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <ThemedText type="small" themeColor="textSecondary" style={{ marginBottom: Spacing.two }}>
                {t('game.shopIntro')}
              </ThemedText>
            }
            renderItem={({ item }) => {
              const missing = item.piece.needs.find((n) => !owned.includes(n));
              return (
                <Card
                  piece={item.piece}
                  state={item.state}
                  missing={CATALOG.find((p) => p.id === missing)?.name ?? ''}
                  short={Math.max(0, item.piece.cost - balance)}
                  onBuy={press}
                  worn={outfit === item.piece.id}
                  onWear={(p) => wear(p.id)}
                />
              );
            }}
          />

          {toast ? (
            <View style={[styles.toast, problem && { backgroundColor: 'rgba(185,28,28,0.96)' }]} pointerEvents="none">
              <Icon name={problem ? 'close' : 'check'} size={16} color="#fff" strokeWidth={3} />
              <ThemedText style={{ color: '#fff', fontWeight: '700', flexShrink: 1 }}>{toast}</ThemedText>
            </View>
          ) : null}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, minHeight: 56 },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.three, paddingVertical: 8, borderRadius: 999 },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  progress: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two, gap: 6 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: '#16a34a' },
  tabs: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two, gap: Spacing.two },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.three, paddingVertical: 10, borderRadius: 999 },
  grid: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.five, gap: Spacing.two },
  cardWrap: { flex: 1 },
  card: { borderRadius: 18, borderWidth: 1.5, overflow: 'hidden', flex: 1 },
  panel: { height: 118, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumb: { width: '86%', height: '82%' },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  info: { padding: Spacing.two, gap: 8, flex: 1, justifyContent: 'space-between' },
  name: { fontWeight: '700', fontSize: 15, lineHeight: 19, minHeight: 38 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 12 },
  short: { textAlign: 'center', marginTop: -2 },
  toast: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(22,163,74,0.96)',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: 14,
  },
});
