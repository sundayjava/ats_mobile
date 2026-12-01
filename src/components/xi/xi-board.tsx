import { type ComponentProps, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import type { PlacedPlayer } from '@/features/xi/lib/board';
import { ROLE_LABEL, type Slot } from '@/features/xi/lib/formations';
import { drag, orbit } from '@/features/xi/lib/gestures';
import { pitchArea } from '@/features/xi/lib/layout';
import { PLAYER_SIZE } from '@/features/xi/lib/pitch';
import { clampView, DEFAULT_VIEW, makeProjector, type View as PitchView } from '@/features/xi/lib/projection';
import { pitchColours, shownTitle, type XiStyle } from '@/features/xi/lib/style';

import { PitchSvg } from './pitch-svg';
import { PlayerToken } from './player-token';

/** A player may be dragged within the pitch's bounds; the board's own limit is applied by the reducer. */
const nameFontFor = (width: number) => Math.round(width * 0.137);

interface Props {
  /** The board's own view, for capturing it as a picture. */
  boardRef?: ComponentProps<typeof View>['ref'];
  width: number;
  height: number;
  players: PlacedPlayer[];
  slots: Slot[];
  view: PitchView;
  onViewChange: (view: PitchView) => void;
  style: XiStyle;
  onMove: (id: number, x: number, y: number) => void;
  onRemove: (id: number) => void;
  onPickSlot: (slot: number) => void;
  /** While the picture is being captured: no spot guides and no selection, as the website's picture has none. */
  exporting?: boolean;
}

/**
 * The poster, live: the headline, the pitch in perspective that can be turned,
 * tilted and zoomed with the fingers, and the players that can each be dragged
 * to where they should stand. What is drawn here is what is captured and shared:
 * the same view is saved as a picture, so nothing is drawn twice or differently.
 *
 * One finger on the grass spins and tilts it. Two fingers: pinch to zoom, twist
 * to turn, drag to move it. Double-tap resets. A finger on a player moves just him.
 */
export function XiBoard({ boardRef, width, height, players, slots, view, onViewChange, style, onMove, onRemove, onPickSlot, exporting = false }: Props) {
  const area = useMemo(() => pitchArea({ width, height }), [width, height]);
  const camera = useMemo(() => makeProjector({ width: area.width, height: area.height }, view), [area, view]);
  const colours = useMemo(() => pitchColours(style), [style]);
  const [selected, setSelected] = useState<number | null>(null);

  // Gestures are made once and read the latest state through these, so a re-render in the
  // middle of a drag does not replace the gesture the finger is still holding.
  const live = useRef({ view, camera, area });
  useEffect(() => {
    live.current = { view, camera, area };
  }, [view, camera, area]);
  const callbacks = useRef({ onViewChange, onMove });
  useEffect(() => {
    callbacks.current = { onViewChange, onMove };
  }, [onViewChange, onMove]);

  /* The gesture callbacks below read refs, but they are called by the touch system when a finger moves,
   * never while rendering, which is what this rule guards against. They read refs on purpose: see above. */
  /* eslint-disable react-hooks/refs */
  const background = useMemo(() => {
    const start = { zoom: 1, yaw: 0 };
    const set = (next: PitchView) => callbacks.current.onViewChange(clampView(next));

    const spin = Gesture.Pan()
      .minPointers(1)
      .maxPointers(1)
      .runOnJS(true)
      .onStart(() => setSelected(null))
      .onChange((e) => set(orbit(live.current.view, e.changeX, e.changeY)));

    const move = Gesture.Pan()
      .minPointers(2)
      .maxPointers(2)
      .runOnJS(true)
      .onChange((e) => set(drag(live.current.view, e.changeX, e.changeY, { width: live.current.area.width, height: live.current.area.height })));

    const pinch = Gesture.Pinch()
      .runOnJS(true)
      .onStart(() => {
        start.zoom = live.current.view.zoom;
      })
      .onUpdate((e) => set({ ...live.current.view, zoom: start.zoom * e.scale }));

    const twist = Gesture.Rotation()
      .runOnJS(true)
      .onStart(() => {
        start.yaw = live.current.view.yaw;
      })
      .onUpdate((e) => set({ ...live.current.view, yaw: start.yaw + (e.rotation * 180) / Math.PI }));

    const reset = Gesture.Tap()
      .numberOfTaps(2)
      .runOnJS(true)
      .onEnd((_e, success) => success && callbacks.current.onViewChange(DEFAULT_VIEW));

    return Gesture.Simultaneous(spin, move, pinch, twist, reset);
  }, []);
  /* eslint-enable react-hooks/refs */

  const base = Math.max(44, Math.min(area.width, area.height) * PLAYER_SIZE);
  const boost = Math.min(1.35, Math.sqrt(view.zoom));
  const taken = new Set(players.map((p) => p.slot));

  const placed = players
    .map((player) => ({ player, at: camera.project(player.x, player.y) }))
    .sort((a, b) => a.at.depth - b.at.depth);

  return (
    <View
      ref={boardRef}
      collapsable={false}
      style={[styles.board, { width, height, backgroundColor: style.background }]}
      accessibilityLabel="Your XI board">
      {/* The headline: above the pitch, and under it when the pitch is zoomed over it. */}
      <View style={[styles.header, { height: area.top }]} pointerEvents="none">
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ color: style.title, fontSize: nameFontFor(width), fontWeight: '900', textTransform: 'uppercase' }}>
          {shownTitle(style)}
        </Text>
        {style.subtitleText.trim() ? (
          <Text style={[styles.subtitle, { backgroundColor: style.title, color: style.background }]} numberOfLines={1}>
            {style.subtitleText.trim()}
          </Text>
        ) : null}
      </View>

      {/* Fingers on the grass turn the pitch. */}
      <GestureDetector gesture={background}>
        <View style={StyleSheet.absoluteFill}>
          <PitchSvg camera={camera} width={width} height={height} top={area.top} colours={colours} />
        </View>
      </GestureDetector>

      {slots.map((slot, index) => {
        if (taken.has(index) || exporting) return null;
        const at = camera.project(slot.x, slot.y);
        const d = base * at.scale * boost;
        return (
          <Pressable
            key={`slot-${index}`}
            accessibilityRole="button"
            accessibilityLabel={`Add a ${ROLE_LABEL[slot.role].toLowerCase()} here`}
            onPress={() => onPickSlot(index)}
            style={[
              styles.slot,
              { left: at.x - d / 2, top: area.top + at.y - d / 2, width: d, height: d, borderRadius: d / 2, borderColor: colours.line },
            ]}>
            <Text style={{ color: colours.line, fontSize: d * 0.34, fontWeight: '800' }}>+</Text>
            <Text style={{ color: colours.line, fontSize: Math.max(8, d * 0.2), fontWeight: '700' }}>{slot.role}</Text>
          </Pressable>
        );
      })}

      {placed.map(({ player, at }) => (
        <DraggablePlayer
          key={player.id}
          player={player}
          x={at.x}
          y={area.top + at.y}
          diameter={base * at.scale * boost}
          selected={!exporting && selected === player.id}
          namesColour={style.names}
          live={live}
          callbacks={callbacks}
          onSelect={setSelected}
          onRemove={() => {
            setSelected(null);
            onRemove(player.id);
          }}
        />
      ))}

      <Text style={[styles.signature, { color: style.title }]} pointerEvents="none">
        ATS
      </Text>
    </View>
  );
}

/** A player that follows a finger: the finger's place is turned back into a spot on the grass, however the pitch is turned. */
function DraggablePlayer({
  player,
  x,
  y,
  diameter,
  selected,
  namesColour,
  live,
  callbacks,
  onSelect,
  onRemove,
}: {
  player: PlacedPlayer;
  x: number;
  y: number;
  diameter: number;
  selected: boolean;
  namesColour: string;
  live: React.RefObject<{ camera: ReturnType<typeof makeProjector>; area: { top: number; width: number; height: number } }>;
  callbacks: React.RefObject<{ onMove: (id: number, x: number, y: number) => void }>;
  onSelect: (id: number | null) => void;
  onRemove: () => void;
}) {
  const origin = useRef({ x: 0, y: 0 });
  const here = useRef({ x, y });
  useEffect(() => {
    here.current = { x, y };
  }, [x, y]);

  /* Called by the touch system as the finger moves, never while rendering. */
  /* eslint-disable react-hooks/refs */
  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .runOnJS(true)
      .minDistance(3)
      .onStart(() => {
        origin.current = { ...here.current };
        onSelect(player.id);
      })
      .onUpdate((e) => {
        const { camera, area } = live.current!;
        const spot = camera.unproject(origin.current.x + e.translationX, origin.current.y - area.top + e.translationY);
        if (spot) callbacks.current!.onMove(player.id, spot.x, spot.y);
      });
    const tap = Gesture.Tap()
      .runOnJS(true)
      .onEnd((_e, success) => success && onSelect(player.id));
    return Gesture.Race(pan, tap);
  }, [player.id, live, callbacks, onSelect]);
  /* eslint-enable react-hooks/refs */

  const box = diameter * 2.4;
  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${player.name}. Drag to move`}
        style={[styles.token, { left: x - box / 2, top: y - diameter / 2, width: box, zIndex: 10 + Math.round(y) }]}>
        <PlayerToken
          id={player.id}
          name={player.name}
          diameter={diameter}
          selected={selected}
          namesColour={namesColour}
          photo={player.photo}
          onRemove={onRemove}
        />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  board: { overflow: 'hidden', borderRadius: 14 },
  header: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, gap: 6 },
  subtitle: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 3, overflow: 'hidden' },
  slot: { position: 'absolute', borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', opacity: 0.85, zIndex: 5 },
  token: { position: 'absolute', alignItems: 'center' },
  signature: { position: 'absolute', left: 14, bottom: 8, fontSize: 18, fontWeight: '900' },
});
