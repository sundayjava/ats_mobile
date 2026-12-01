import { type ComponentProps, type Ref, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { type GestureResponderEvent, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlacedPlayer } from '@/features/xi/lib/board';
import { ROLE_LABEL, type Slot } from '@/features/xi/lib/formations';
import { isDoubleTap, orbit, type Pair, type Point, REFERENCE_WIDTH, TAP, twoFingers } from '@/features/xi/lib/gestures';
import { pitchArea } from '@/features/xi/lib/layout';
import { PLAYER_SIZE } from '@/features/xi/lib/pitch';
import { clampView, DEFAULT_VIEW, makeProjector, type Projector, type View as PitchView } from '@/features/xi/lib/projection';
import { pitchColours, shownTitle, type XiStyle } from '@/features/xi/lib/style';

import { PitchSvg } from './pitch-svg';
import { PlayerToken } from './player-token';

/** What a View's ref points at: React Native's own name for it isn't exported. */
export type HostView = ComponentProps<typeof View> extends { ref?: Ref<infer Element> } ? Element : never;

/** The clock, read only by touch handlers (never while rendering). */
const nowMs = () => Date.now();

const nameFontFor = (width: number) => Math.round(width * 0.137);

interface Props {
  /** The board's own view, for capturing it as a picture and for finding where on the screen it is. */
  boardRef: RefObject<HostView | null>;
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
  /** Fingers on the grass move the pitch. Off, they scroll the page instead (the board is most of the screen). */
  gestures: boolean;
  /** While the picture is being captured: no spot guides and no selection, as the website's picture has none. */
  exporting?: boolean;
}

/**
 * The poster, live: the headline, the pitch in perspective that can be turned,
 * tilted and zoomed with the fingers, and the players that can each be dragged
 * to where they should stand. What is drawn here is what is captured and shared.
 *
 * One finger on the grass spins and tilts it. Two fingers: pinch to zoom, twist to
 * turn, drag to move it. Double-tap resets. A finger on a player moves just him.
 *
 * The touches are read directly (not through a gesture library) and the board
 * REFUSES to give them up: the page it sits in scrolls, and a scrolling page takes
 * a vertical drag unless the thing under the finger says it will not let go.
 */
export function XiBoard({ boardRef, width, height, players, slots, view, onViewChange, style, onMove, onRemove, onPickSlot, gestures, exporting = false }: Props) {
  const area = useMemo(() => pitchArea({ width, height }), [width, height]);
  const camera = useMemo(() => makeProjector({ width: area.width, height: area.height }, view), [area, view]);
  const colours = useMemo(() => pitchColours(style), [style]);
  const [selected, setSelected] = useState<number | null>(null);

  // The touch handlers are made once; they read the latest state through this.
  const live = useRef({ view, camera, area, gestures, onViewChange, onMove });
  useEffect(() => {
    live.current = { view, camera, area, gestures, onViewChange, onMove };
  }, [view, camera, area, gestures, onViewChange, onMove]);

  // Where the board is on the screen, read when a finger lands (it moves as the page scrolls).
  const boardAt = useRef({ x: 0, y: 0 });
  /** False from the moment a finger lands until the board's place has been read: moves before that would be measured against the wrong place. */
  const ready = useRef(false);
  const frame = useRef(0);

  /**
   * The view as the fingers have made it so far. Every move is worked out from THIS, not
   * from what has been drawn: the screen is redrawn once a frame, and touches arrive faster
   * than that, so working from the drawn view meant each move was computed from an old
   * angle and the pitch lost part of every fast stroke, or jumped back.
   */
  const model = useRef(view);
  const touching = useRef(false);
  useEffect(() => {
    // Between touches the buttons, a reset or a restored board may change the view: follow them.
    if (!touching.current) model.current = view;
  }, [view]);

  /** At most one redraw per frame, however fast the touches arrive: a screenful of redraws per finger-move is what makes a board feel stuck. */
  const change = (next: PitchView) => {
    model.current = clampView(next);
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      live.current.onViewChange(model.current);
    });
  };
  const flush = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    live.current.onViewChange(model.current);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /* The handlers below read refs, but they are called by the touch system when a finger moves, never
   * while rendering, which is what this rule guards against. */
  /* eslint-disable react-hooks/refs */
  const responder = useMemo(() => {
    const fingers = { pair: null as Pair | null, one: null as Point | null };
    const touch = { at: 0, x: 0, y: 0, moved: false };
    const taps = { last: null as { at: number; x: number; y: number } | null };

    const points = (event: GestureResponderEvent): Point[] =>
      event.nativeEvent.touches.map((t) => ({
        x: t.pageX - boardAt.current.x,
        y: t.pageY - boardAt.current.y - live.current.area.top,
      }));
    const current = () => model.current;

    return PanResponder.create({
      // The board takes the touch, and keeps it: the scrolling page must not.
      onStartShouldSetPanResponder: () => live.current.gestures,
      onMoveShouldSetPanResponder: () => live.current.gestures,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,

      onPanResponderGrant: (event) => {
        ready.current = false;
        boardRef.current?.measureInWindow((x, y) => {
          boardAt.current = { x, y };
          ready.current = true;
        });
        touching.current = true;
        model.current = live.current.view;
        setSelected(null);
        const p = event.nativeEvent;
        fingers.pair = null;
        fingers.one = null;
        touch.at = nowMs();
        touch.x = p.pageX;
        touch.y = p.pageY;
        touch.moved = false;
      },

      onPanResponderMove: (event) => {
        if (!ready.current) return;
        const touches = points(event);
        const first = event.nativeEvent.touches[0];
        if (first && Math.hypot(first.pageX - touch.x, first.pageY - touch.y) > TAP.maxMovePx) touch.moved = true;
        if (touches.length > 1) touch.moved = true;

        const size = { width: live.current.area.width, height: live.current.area.height };

        if (touches.length >= 2) {
          const pair = { a: touches[0]!, b: touches[1]! };
          // The moment the second finger lands is the start of the pinch: nothing to apply yet.
          if (fingers.pair) change(twoFingers(current(), fingers.pair, pair, size));
          fingers.pair = pair;
          fingers.one = null;
          return;
        }

        const one = touches[0];
        if (!one) return;
        // From two fingers back to one: start the spin afresh, without a jump.
        if (fingers.pair) fingers.pair = null;
        else if (fingers.one) change(orbit(current(), ((one.x - fingers.one.x) * REFERENCE_WIDTH) / size.width, ((one.y - fingers.one.y) * REFERENCE_WIDTH) / size.width));
        fingers.one = one;
      },

      onPanResponderRelease: (event) => {
        // A quick touch that barely moved is a tap; two close together reset the view.
        if (!touch.moved && nowMs() - touch.at <= TAP.maxMs) {
          const tap = { at: nowMs(), x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
          if (isDoubleTap(taps.last, tap)) {
            taps.last = null;
            model.current = DEFAULT_VIEW;
            live.current.onViewChange(DEFAULT_VIEW);
          } else {
            taps.last = tap;
          }
        }
        fingers.pair = null;
        fingers.one = null;
        // The last position is always drawn, even if the final move fell between frames.
        touching.current = false;
        flush();
      },
      onPanResponderTerminate: () => {
        fingers.pair = null;
        fingers.one = null;
        touching.current = false;
        flush();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      accessibilityLabel="Your XI board"
      {...responder.panHandlers}>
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

      <PitchSvg camera={camera} width={width} height={height} top={area.top} colours={colours} />

      {slots.map((slot, index) => {
        if (taken.has(index) || exporting) return null;
        const at = camera.project(slot.x, slot.y);
        return (
          <Pressable
            key={`slot-${index}`}
            accessibilityRole="button"
            accessibilityLabel={`Add a ${ROLE_LABEL[slot.role].toLowerCase()} here`}
            onPress={() => onPickSlot(index)}
            style={[
              styles.slot,
              {
                width: base,
                height: base,
                borderRadius: base / 2,
                borderColor: colours.line,
                // Placed and sized by transform: moving or scaling does not make the phone lay it out again.
                transform: [{ translateX: at.x - base / 2 }, { translateY: area.top + at.y - base / 2 }, { scale: at.scale * boost }],
              },
            ]}>
            <Text style={{ color: colours.line, fontSize: base * 0.34, fontWeight: '800' }}>+</Text>
            <Text style={{ color: colours.line, fontSize: Math.max(8, base * 0.2), fontWeight: '700' }}>{slot.role}</Text>
          </Pressable>
        );
      })}

      {placed.map(({ player, at }) => (
        <DraggablePlayer
          key={player.id}
          player={player}
          x={at.x}
          y={area.top + at.y}
          diameter={base}
          scale={at.scale * boost}
          selected={!exporting && selected === player.id}
          namesColour={style.names}
          boardAt={boardAt}
          boardRef={boardRef}
          ready={ready}
          live={live}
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
  scale,
  selected,
  namesColour,
  boardAt,
  boardRef,
  ready: readyRef,
  live,
  onSelect,
  onRemove,
}: {
  player: PlacedPlayer;
  x: number;
  y: number;
  /** The player's size at the pitch's centre; he is scaled from this by `scale` for perspective. */
  diameter: number;
  scale: number;
  selected: boolean;
  namesColour: string;
  boardAt: RefObject<{ x: number; y: number }>;
  boardRef: RefObject<HostView | null>;
  ready: RefObject<boolean>;
  live: RefObject<{ camera: Projector; area: { top: number; width: number; height: number }; onMove: (id: number, x: number, y: number) => void }>;
  onSelect: (id: number | null) => void;
  onRemove: () => void;
}) {
  const here = useRef({ x, y });
  useEffect(() => {
    here.current = { x, y };
  }, [x, y]);
  const latest = useRef({ id: player.id, onSelect });
  useEffect(() => {
    latest.current = { id: player.id, onSelect };
  }, [player.id, onSelect]);

  /* Called by the touch system as the finger moves, never while rendering. */
  /* eslint-disable react-hooks/refs */
  const responder = useMemo(() => {
    const start = { x: 0, y: 0, moved: false, at: 0 };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        readyRef.current = false;
        boardRef.current?.measureInWindow((bx, by) => {
          boardAt.current = { x: bx, y: by };
          readyRef.current = true;
        });
        start.x = here.current.x;
        start.y = here.current.y;
        start.moved = false;
        start.at = nowMs();
        latest.current.onSelect(latest.current.id);
      },
      onPanResponderMove: (_event, gesture) => {
        if (Math.hypot(gesture.dx, gesture.dy) > TAP.maxMovePx) start.moved = true;
        if (!start.moved || !readyRef.current) return;
        const { camera, area, onMove } = live.current!;
        const spot = camera.unproject(start.x + gesture.dx, start.y - area.top + gesture.dy);
        if (spot) onMove(latest.current.id, spot.x, spot.y);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/refs */

  const box = diameter * 2.4;
  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${player.name}. Drag to move`}
      style={[
        styles.token,
        {
          width: box,
          zIndex: 10 + Math.round(y),
          // Placed and sized by transform about the middle of his photo: no layout work per frame.
          transformOrigin: [box / 2, diameter / 2, 0],
          transform: [{ translateX: x - box / 2 }, { translateY: y - diameter / 2 }, { scale }],
        },
      ]}
      {...responder.panHandlers}>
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
  );
}

const styles = StyleSheet.create({
  board: { overflow: 'hidden', borderRadius: 14 },
  header: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, gap: 6 },
  subtitle: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 3, overflow: 'hidden' },
  slot: { position: 'absolute', left: 0, top: 0, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', opacity: 0.85, zIndex: 5 },
  token: { position: 'absolute', left: 0, top: 0, alignItems: 'center' },
  signature: { position: 'absolute', left: 14, bottom: 8, fontSize: 18, fontWeight: '900' },
});
