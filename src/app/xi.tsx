import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayerPicker } from '@/components/xi/player-picker';
import { type HostView, XiBoard } from '@/components/xi/xi-board';
import { Icon } from '@/components/icon';
import { SoftChip } from '@/components/soft-chip';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { useClub } from '@/features/club/store';
import { boardReducer, type BoardPlayer, initialBoard, MAX_PLAYERS } from '@/features/xi/lib/board';
import { FORMATIONS, type Role, slotsOf } from '@/features/xi/lib/formations';
import { POSTER_SIZE } from '@/features/xi/lib/layout';
import { clampView, DEFAULT_VIEW, type View as PitchView } from '@/features/xi/lib/projection';
import { readSavedBoard, writeSavedBoard } from '@/features/xi/lib/storage';
import {
  cleanText,
  DEFAULT_STYLE,
  type Look,
  LOOKS,
  lookStyle,
  parseStyle,
  serializeStyle,
  STYLE_STORAGE_KEY,
  TITLE_MAX,
  type XiStyle,
} from '@/features/xi/lib/style';
import { useTheme } from '@/hooks/use-theme';

const TURN_STEP = 15;
const TILT_STEP = 6;

/** A frame or two, so what was just set (no guides, nothing selected) is on screen before it is captured. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 120));

export default function XiScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const clubs = useClub((s) => s.clubs);

  const [board, dispatch] = useReducer(boardReducer, undefined, () => initialBoard());
  const [view, setView] = useState<PitchView>(DEFAULT_VIEW);
  const [style, setStyle] = useState<XiStyle>(DEFAULT_STYLE);
  const slots = useMemo(() => slotsOf(board.formation), [board.formation]);

  const [picking, setPicking] = useState(false);
  const [targetSlot, setTargetSlot] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const boardRef = useRef<HostView>(null);
  // On: fingers on the pitch move it. Off: they scroll the page (the board is most of the screen).

  // What was built last time is put back before anything is saved over it.
  const restored = useRef(false);
  useEffect(() => {
    let alive = true;
    void Promise.all([readSavedBoard(), AsyncStorage.getItem(STYLE_STORAGE_KEY).catch(() => null)]).then(([saved, savedStyle]) => {
      if (!alive) return;
      if (saved) dispatch({ type: 'load', board: saved });
      if (savedStyle) setStyle(parseStyle(savedStyle));
      restored.current = true;
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    const timer = setTimeout(() => void writeSavedBoard(board), 400);
    return () => clearTimeout(timer);
  }, [board]);
  useEffect(() => {
    if (!restored.current) return;
    AsyncStorage.setItem(STYLE_STORAGE_KEY, serializeStyle(style)).catch(() => undefined);
  }, [style]);

  const onBoard = useMemo(() => new Set(board.players.map((p) => p.id)), [board.players]);
  const full = board.players.length >= MAX_PLAYERS;
  const pitchList = useMemo(() => board.players.map((p) => ({ id: p.id, name: p.name })), [board.players]);

  // The spot being filled, only while it is still empty (he may have been placed there another way).
  const activeSlot = targetSlot !== null && !full && !board.players.some((p) => p.slot === targetSlot) ? targetSlot : null;
  const targetRole: Role | null = activeSlot === null ? null : (slots[activeSlot]?.role ?? null);

  const add = useCallback(
    (player: BoardPlayer) => {
      dispatch({ type: 'add', player, slot: activeSlot ?? undefined });
      setTargetSlot(null);
    },
    [activeSlot],
  );

  const boardWidth = Math.min(screenWidth - 2 * Spacing.three, MaxContentWidth - 2 * Spacing.three);
  const boardHeight = Math.round((boardWidth * POSTER_SIZE.height) / POSTER_SIZE.width);

  const change = (patch: Partial<PitchView>) => setView((current) => clampView({ ...current, ...patch }));

  async function share() {
    if (board.players.length === 0 || exporting) return;
    setNote(null);
    setExporting(true);
    try {
      await settle();
      // Always the same size, 1024 by 1280, whatever the phone: the picture is captured at it.
      const uri = await captureRef(boardRef, { format: 'png', quality: 1, width: POSTER_SIZE.width, height: POSTER_SIZE.height, result: 'tmpfile' });
      if (!(await Sharing.isAvailableAsync())) {
        setNote(t('xi.cannotShare'));
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('xi.shareTitle') });
    } catch {
      setNote(t('xi.shareFailed'));
    } finally {
      setExporting(false);
    }
  }

  const pickLook = (look: Look) => setStyle((s) => ({ ...lookStyle(look), titleText: s.titleText, subtitleText: s.subtitleText }));

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        {/* Opened from the drawer, on top of the tabs: a back button, the title, and how many are picked. */}
        <View style={styles.pinned}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={8} style={styles.back}>
            <Icon name="left" size={26} color={theme.text} />
          </Pressable>
          <ThemedText type="title" accessibilityRole="header" style={{ flex: 1 }}>
            {t('xi.title')}
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            {board.players.length}/{MAX_PLAYERS}
          </ThemedText>
        </View>
        <ScrollView showsHorizontalScrollIndicator={false} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          <ScrollView showsVerticalScrollIndicator={false} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {FORMATIONS.map((name) => (
              <SoftChip key={name} active={name === board.formation} onPress={() => dispatch({ type: 'formation', formation: name })} style={styles.chip}>
                <ThemedText type="smallBold" style={{ color: name === board.formation ? theme.text : theme.textSecondary }}>
                  {name}
                </ThemedText>
              </SoftChip>
            ))}
          </ScrollView>

          <View style={{ alignSelf: 'center' }}>
            <XiBoard
              boardRef={boardRef}
              width={boardWidth}
              height={boardHeight}
              players={board.players}
              slots={slots}
              view={view}
              style={style}
              exporting={exporting}
              onMove={(id, x, y) => dispatch({ type: 'move', id, x, y })}
              onRemove={(id) => dispatch({ type: 'remove', id })}
              onPickSlot={(slot) => {
                setTargetSlot(slot);
                setPicking(true);
              }}
            />
          </View>

          <View style={styles.controls}>
            {(
              [
                [t('xi.turn'), [['rotateLeft', t('xi.turnLeft'), () => change({ yaw: view.yaw - TURN_STEP })], ['rotateRight', t('xi.turnRight'), () => change({ yaw: view.yaw + TURN_STEP })]]],
                [t('xi.tilt'), [['down', t('xi.tiltDown'), () => change({ tilt: view.tilt - TILT_STEP })], ['up', t('xi.tiltUp'), () => change({ tilt: view.tilt + TILT_STEP })]]],
                [t('xi.zoom'), [['minus', t('xi.zoomOut'), () => change({ zoom: view.zoom / 1.25, panX: view.panX / 1.25, panY: view.panY / 1.25 })], ['plus', t('xi.zoomIn'), () => change({ zoom: view.zoom * 1.25 })]]],
              ] as const
            ).map(([title, buttons]) => (
              <View key={title} style={styles.controlGroup}>
                <ThemedText type="small" themeColor="textSecondary">
                  {title}
                </ThemedText>
                <View style={[styles.controlPair, { backgroundColor: theme.backgroundElement }]}>
                  {buttons.map(([glyph, label, onPress], i) => (
                    <Pressable
                      key={label}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      onPress={onPress}
                      style={[styles.control, i === 0 && { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: theme.textSecondary }]}>
                      <Icon name={glyph} size={22} color={theme.text} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('xi.resetView')} onPress={() => setView(DEFAULT_VIEW)} style={styles.reset}>
            <Icon name="reset" size={16} color={theme.textSecondary} />
            <ThemedText themeColor="textSecondary">{t('xi.resetView')}</ThemedText>
          </Pressable>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setTargetSlot(null);
                setPicking(true);
              }}
              style={[styles.primary, { flex: 1 }]}>
              <ThemedText style={styles.primaryText}>{full ? t('xi.complete') : t('xi.addPlayers')}</ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={board.players.length === 0}
              onPress={() => dispatch({ type: 'clear' })}
              style={[styles.secondary, { backgroundColor: theme.backgroundElement, opacity: board.players.length === 0 ? 0.4 : 1 }]}>
              <ThemedText style={{ color: '#dc2626', fontWeight: '700' }}>{t('xi.clear')}</ThemedText>
            </Pressable>
          </View>

          <ThemedText type="smallBold" themeColor="textSecondary">
            {t('xi.look')}
          </ThemedText>
          <ScrollView showsVerticalScrollIndicator={false} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {LOOKS.map((look) => (
              <Pressable key={look.id} accessibilityRole="button" onPress={() => pickLook(look)} style={styles.look}>
                <View style={[styles.swatch, { backgroundColor: look.background }]}>
                  <View style={[styles.swatchPitch, { backgroundColor: look.pitch }]} />
                </View>
                <ThemedText type="small" numberOfLines={1} style={{ maxWidth: 88 }}>
                  {look.label}
                </ThemedText>
              </Pressable>
            ))}
          </ScrollView>

          <TextInput
            value={style.titleText}
            onChangeText={(value) => setStyle((s) => ({ ...s, titleText: cleanText(value, TITLE_MAX, '') }))}
            maxLength={TITLE_MAX}
            placeholder={t('xi.titlePlaceholder')}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('xi.titleLabel')}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />

          <Pressable
            accessibilityRole="button"
            disabled={board.players.length === 0 || exporting}
            onPress={() => void share()}
            style={[styles.primary, (board.players.length === 0 || exporting) && { opacity: 0.45 }]}>
            <ThemedText style={styles.primaryText}>{exporting ? t('xi.preparing') : t('xi.share')}</ThemedText>
          </Pressable>
          {board.players.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {t('xi.shareNeedsPlayers')}
            </ThemedText>
          ) : null}
          {note ? <ThemedText style={{ color: '#dc2626' }}>{note}</ThemedText> : null}
          <ListAd />
        </ScrollView>

        <PlayerPicker
          visible={picking}
          clubs={clubs}
          onBoard={onBoard}
          pitch={pitchList}
          target={targetRole}
          onAdd={add}
          onRemove={(id) => dispatch({ type: 'remove', id })}
          onClose={() => {
            setPicking(false);
            setTargetSlot(null);
          }}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  pinned: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.two, paddingTop: Spacing.one, paddingBottom: Spacing.two },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.five },
  titleRow: { flexDirection: 'row', alignItems: 'baseline' },
  chips: { gap: Spacing.two },
  chip: { minHeight: 40, borderRadius: 20, paddingHorizontal: Spacing.three, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', justifyContent: 'space-between' },
  controlGroup: { alignItems: 'center', gap: 4 },
  controlPair: { flexDirection: 'row', borderRadius: 12, overflow: 'hidden' },
  control: { width: 52, height: 44, alignItems: 'center', justifyContent: 'center' },
  reset: { minHeight: 36, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.two },
  primary: { minHeight: 52, borderRadius: 12, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontWeight: '700' },
  secondary: { minHeight: 52, paddingHorizontal: Spacing.four, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  look: { alignItems: 'center', gap: 4 },
  swatch: { width: 64, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  swatchPitch: { width: 40, height: 26, borderRadius: 4 },
  input: { minHeight: 48, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 },
});
