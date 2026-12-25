import { Image } from 'expo-image';
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, type GestureResponderEvent, type LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';

import { CANVAS, LAYERS, PIECES, PITCH } from './art/layers.generated';
import { type LitterItem, touched } from './litter';
import { Litter } from './litter-art';

/** The pieces that are painted onto the grass itself: rubbish lies over these, but under everything standing on the pitch. */
/** At night these keep their own light: they are drawn over the darkness, so they still shine. */
const GLOWS = new Set(['floodlights', 'fireworks', 'scoreboard', 'led']);
const SURFACE = new Set(['stripes', 'diamond', 'lines', 'logo', 'sprinklers']);
/** How far out the player can pinch: the stadium can shrink to half the width of the screen. */
const MIN_ZOOM = 0.5;
/** The "whole stadium" button: the artwork exactly as wide as the screen. */
const WHOLE_ZOOM = 1;
/** How far in the player can pinch: close enough to see the people in the stands. */
const MAX_ZOOM = 8;
/**
 * The pictures are laid out this many times larger than the screen needs and shrunk back with the zoom, so the phone loads
 * them sharp enough to still look good when zoomed in.
 */
const RENDER = 3;
const START_ZOOM = 2;
/** The brush, in dp on the screen, so it feels the same however far the stadium is zoomed. */
const BRUSH_DP = 16;

/** What one finger does: sweeps up rubbish, or moves the stadium. Two fingers always pinch and move. */
export type TouchMode = 'clean' | 'move';
/** Asks the view to jump: to the pitch (zoomed in, centred) or to the whole stadium. `n` changes each time, so asking twice works. */
export type ViewCommand = { kind: 'pitch' | 'whole'; n: number };

interface Props {
  owned: readonly string[];
  /** The rubbish lying on the pitch. */
  litter: readonly LitterItem[];
  /** Called with the ids of pieces the player has just swept up. */
  onPickUp: (ids: string[]) => void;
  mode: TouchMode;
  command: ViewCommand;
  /** Show the stadium at night: darker, and lit up if the player has bought floodlights. */
  night?: boolean;
}

type Touch = { pageX: number; pageY: number; locationX: number; locationY: number };

/** The player's stadium: the layered artwork, the rubbish on the pitch, and the touch handling. */
export const StadiumView = memo(function StadiumView({ owned, litter, onPickUp, mode, command, night = false }: Props) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  /* where the stadium sits: scale s and offset (tx, ty) from centred; the base size fits the width */
  const k0 = box ? box.w / CANVAS.width : 1;
  const cw = box ? box.w : 0;
  const ch = CANVAS.height * k0;
  const offY = box ? (box.h - ch) / 2 : 0;
  const view = useRef({ s: START_ZOOM, tx: 0, ty: 0 });
  const [anim] = useState(() => {
    const zoom = new Animated.Value(START_ZOOM);
    return { s: zoom, shown: Animated.divide(zoom, RENDER), tx: new Animated.Value(0), ty: new Animated.Value(0) };
  });
  const geo = useRef({ k0, cw, ch, offY, w: 0, h: 0 });

  const litterRef = useRef(litter);
  const onPickUpRef = useRef(onPickUp);
  const modeRef = useRef(mode);
  /** Pieces already reported, so a slow swipe over one does not report it twice. */
  const reported = useRef(new Set<string>());
  useEffect(() => {
    litterRef.current = litter;
    onPickUpRef.current = onPickUp;
    modeRef.current = mode;
  });

  const clamp = (s: number, tx: number, ty: number) => {
    const g = geo.current;
    const cs = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, s));
    // Any point of the artwork may be brought to the middle of the screen, however small the stadium is on a tall phone.
    const mx = (g.cw * cs) / 2;
    const my = (g.ch * cs) / 2;
    return { s: cs, tx: Math.min(mx, Math.max(-mx, tx)), ty: Math.min(my, Math.max(-my, ty)) };
  };
  const apply = (s: number, tx: number, ty: number) => {
    const v = clamp(s, tx, ty);
    view.current = v;
    anim.s.setValue(v.s);
    anim.tx.setValue(v.tx);
    anim.ty.setValue(v.ty);
  };

  /* jumping: to the pitch, centred, or back to the whole stadium */
  useEffect(() => {
    geo.current = { k0, cw, ch, offY, w: box?.w ?? 0, h: box?.h ?? 0 };
    if (!box) return;
    if (command.kind === 'whole') {
      apply(WHOLE_ZOOM, 0, 0);
    } else {
      // The pitch's middle is a little below the artwork's middle, so lift the picture by that much.
      const pitchMidX = (PITCH[0][0] + PITCH[1][0]) / 2;
      const pitchMidY = (PITCH[0][1] + PITCH[3][1]) / 2;
      apply(
        START_ZOOM,
        -(pitchMidX - (CANVAS.originX + CANVAS.width / 2)) * k0 * START_ZOOM,
        -(pitchMidY - (CANVAS.originY + CANVAS.height / 2)) * k0 * START_ZOOM,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box?.w, box?.h, command.n]);

  /* touch: positions are measured on the screen (pageX/Y) and turned into the container's own coordinates */
  const origin = useRef({ x: 0, y: 0 });
  const toCanvas = (x: number, y: number) => {
    const g = geo.current;
    const v = view.current;
    const px = g.cw / 2 + (x - g.cw / 2 - v.tx) / v.s;
    const py = g.ch / 2 + (y - g.offY - g.ch / 2 - v.ty) / v.s;
    return { x: px / g.k0 + CANVAS.originX, y: py / g.k0 + CANVAS.originY };
  };
  const local = (t: Touch) => ({ x: t.pageX - origin.current.x, y: t.pageY - origin.current.y });

  const gesture = useRef<{
    mode: 'none' | 'sweep' | 'drag' | 'pinch';
    lx: number;
    ly: number;
    x0: number;
    y0: number;
    tx0: number;
    ty0: number;
    dist: number;
    s: number;
    px: number;
    py: number;
  }>({
    mode: 'none',
    lx: 0,
    ly: 0,
    x0: 0,
    y0: 0,
    tx0: 0,
    ty0: 0,
    dist: 0,
    s: 1,
    px: 0,
    py: 0,
  });

  const sweepAt = (x: number, y: number, found: string[]) => {
    const r = BRUSH_DP / (geo.current.k0 * view.current.s);
    for (const item of touched(litterRef.current, x, y, r)) {
      if (!reported.current.has(item.id)) {
        reported.current.add(item.id);
        found.push(item.id);
      }
    }
  };

  const startFrom = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches as unknown as Touch[];
    const g = gesture.current;
    if (t.length === 0) {
      g.mode = 'none';
      return;
    }
    // The first finger tells where the container is on the screen: its place inside the container is known.
    origin.current = { x: t[0].pageX - t[0].locationX, y: t[0].pageY - t[0].locationY };
    if (t.length >= 2) {
      const a = local(t[0]);
      const b = local(t[1]);
      const p = toCanvas((a.x + b.x) / 2, (a.y + b.y) / 2);
      g.mode = 'pinch';
      g.dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      g.s = view.current.s;
      g.px = p.x;
      g.py = p.y;
    } else if (modeRef.current === 'move') {
      const a = local(t[0]);
      g.mode = 'drag';
      g.x0 = a.x;
      g.y0 = a.y;
      g.tx0 = view.current.tx;
      g.ty0 = view.current.ty;
    } else {
      const a = local(t[0]);
      const p = toCanvas(a.x, a.y);
      g.mode = 'sweep';
      g.lx = p.x;
      g.ly = p.y;
      const found: string[] = [];
      sweepAt(p.x, p.y, found);
      if (found.length) onPickUpRef.current(found);
    }
  };

  // The handlers only touch refs when a finger moves, never while drawing, so the rule about refs in render does not apply.
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: startFrom,
      onPanResponderMove: (e) => {
        const t = e.nativeEvent.touches as unknown as Touch[];
        const g = gesture.current;
        // A finger added or lifted: start the gesture again from the fingers that are down now.
        if ((t.length >= 2 && g.mode !== 'pinch') || (t.length === 1 && g.mode === 'pinch')) return startFrom(e);
        if (g.mode === 'sweep' && t.length === 1) {
          const a = local(t[0]);
          const p = toCanvas(a.x, a.y);
          const steps = Math.max(1, Math.ceil(Math.hypot(p.x - g.lx, p.y - g.ly) / 6));
          const found: string[] = [];
          for (let i = 1; i <= steps; i++) sweepAt(g.lx + ((p.x - g.lx) * i) / steps, g.ly + ((p.y - g.ly) * i) / steps, found);
          g.lx = p.x;
          g.ly = p.y;
          if (found.length) onPickUpRef.current(found);
        } else if (g.mode === 'drag' && t.length === 1) {
          const a = local(t[0]);
          apply(view.current.s, g.tx0 + (a.x - g.x0), g.ty0 + (a.y - g.y0));
        } else if (g.mode === 'pinch' && t.length >= 2) {
          const a = local(t[0]);
          const b = local(t[1]);
          const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
          const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (g.s * d) / g.dist));
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          // Keep the point that started under the fingers under them now.
          const now = geo.current;
          const lx = (g.px - CANVAS.originX) * now.k0;
          const ly = (g.py - CANVAS.originY) * now.k0;
          apply(s, mx - now.cw / 2 - s * (lx - now.cw / 2), my - now.offY - now.ch / 2 - s * (ly - now.ch / 2));
        }
      },
      onPanResponderRelease: () => {
        gesture.current.mode = 'none';
      },
      onPanResponderTerminate: () => {
        gesture.current.mode = 'none';
      },
    }),
  );

  const ownedSet = new Set(owned);
  const pieces = PIECES.filter((p) => ownedSet.has(p.id));
  const surface = pieces.filter((p) => SURFACE.has(p.id));
  const standing = pieces.filter((p) => !SURFACE.has(p.id) && !(night && GLOWS.has(p.id)));
  const glowing = night ? pieces.filter((p) => GLOWS.has(p.id)) : [];
  const floodlit = ownedSet.has('floodlights');

  const layer = (id: string) => {
    const l = LAYERS[id];
    if (!l) return null;
    return (
      <Image
        key={id}
        source={l.source}
        contentFit="fill"
        style={{
          position: 'absolute',
          left: (l.x - CANVAS.originX) * k0 * RENDER,
          top: (l.y - CANVAS.originY) * k0 * RENDER,
          width: l.width * k0 * RENDER,
          height: l.height * k0 * RENDER,
        }}
      />
    );
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox((b) => (b && b.w === width && b.h === height ? b : { w: width, h: height }));
  };

  return (
    <View style={[styles.root, night && styles.rootNight]} onLayout={onLayout} {...responder.panHandlers}>
      {box ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: (cw - cw * RENDER) / 2,
            top: offY + (ch - ch * RENDER) / 2,
            width: cw * RENDER,
            height: ch * RENDER,
            transform: [{ translateX: anim.tx }, { translateY: anim.ty }, { scale: anim.shown }],
          }}
        >
          {layer('base')}
          {surface.map((p) => layer(p.id))}
          <Svg
            width={cw * RENDER}
            height={ch * RENDER}
            viewBox={`${CANVAS.originX} ${CANVAS.originY} ${CANVAS.width} ${CANVAS.height}`}
            style={StyleSheet.absoluteFill}
          >
            {litter.map((i) => (
              <Litter key={i.id} kind={i.kind} x={i.x} y={i.y} angle={i.angle} />
            ))}
          </Svg>
          {standing.map((p) => layer(p.id))}
          {night ? (
            <Svg
              width={cw * RENDER}
              height={ch * RENDER}
              viewBox={`${CANVAS.originX} ${CANVAS.originY} ${CANVAS.width} ${CANVAS.height}`}
              style={StyleSheet.absoluteFill}
            >
              <Defs>
                <RadialGradient id="flood" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#fff3b8" stopOpacity={0.4} />
                  <Stop offset="1" stopColor="#fff3b8" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect x={CANVAS.originX} y={CANVAS.originY} width={CANVAS.width} height={CANVAS.height} fill="#050d24" opacity={floodlit ? 0.42 : 0.62} />
              {floodlit ? <Ellipse cx={400} cy={360} rx={380} ry={220} fill="url(#flood)" /> : null}
            </Svg>
          ) : null}
          {glowing.map((p) => layer(p.id))}
        </Animated.View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: '#8ccbf5' },
  rootNight: { backgroundColor: '#0a1636' },
});
