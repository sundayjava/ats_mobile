import { Image } from 'expo-image';
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, type GestureResponderEvent, type LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Polygon, RadialGradient, Stop } from 'react-native-svg';

import { CANVAS, LAYERS, PIECES, PITCH } from './art/layers.generated';
import { type Cell, CELL, cleanliness, createField, DOLLARS_PER_LEVEL, grow, quantise, wipe } from './mud';

/** The pieces that are painted onto the grass itself: mud lies over these, but under everything standing on the pitch. */
const SURFACE = new Set(['stripes', 'diamond', 'lines', 'logo', 'sprinklers']);
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const START_ZOOM = 2;
/** The brush, in dp on the screen, so it feels the same however far the stadium is zoomed. */
const BRUSH_DP = 20;
const GROW_EVERY_MS = 800;

const pitchPoints = PITCH.map((p) => p.join(',')).join(' ');

const Blob = memo(function Blob({ cx, cy, q, seed }: { cx: number; cy: number; q: number; seed: number }) {
  if (q <= 0) return null;
  const o = q / 4;
  const dx = ((seed * 37) % 11) - 5;
  const dy = ((seed * 53) % 7) - 3;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={CELL * 0.95} fill="url(#mud)" opacity={o} />
      {q >= 2 ? <Circle cx={cx + dx} cy={cy + dy} r={4 + (seed % 3)} fill="#3b2614" opacity={o * 0.75} /> : null}
    </G>
  );
});

interface Props {
  owned: readonly string[];
  /** Called now and then with the dollars earned by wiping since the last call. */
  onEarn: (dollars: number) => void;
  /** Called with the cleanliness (0 to 1) whenever it changes noticeably. */
  onClean?: (clean: number) => void;
  /** Counts up each time the player asks to see the whole stadium again. */
  resetKey?: number;
}

/**
 * The player's stadium: the layered artwork, a mud layer that slowly returns on the pitch, and the touch handling.
 * One finger wipes the mud away; two fingers pinch to zoom and drag to move.
 */
export function StadiumView({ owned, onEarn, onClean, resetKey = 0 }: Props) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [cells] = useState<Cell[]>(() => createField());
  const [q, setQ] = useState<number[]>(() => cells.map((c) => quantise(c.level)));
  const dirty = useRef(false);
  const unpaid = useRef(0);

  const onEarnRef = useRef(onEarn);
  const onCleanRef = useRef(onClean);
  useEffect(() => {
    onEarnRef.current = onEarn;
    onCleanRef.current = onClean;
  });

  /* where the stadium sits: scale s and offset (tx, ty) from centred; the base size fits the width */
  const k0 = box ? box.w / CANVAS.width : 1;
  const cw = box ? box.w : 0;
  const ch = CANVAS.height * k0;
  const offY = box ? (box.h - ch) / 2 : 0;
  const view = useRef({ s: START_ZOOM, tx: 0, ty: 0 });
  const [anim] = useState(() => ({
    s: new Animated.Value(START_ZOOM),
    tx: new Animated.Value(0),
    ty: new Animated.Value(0),
  }));
  const geo = useRef({ k0, cw, ch, offY, w: 0, h: 0 });
  useEffect(() => {
    geo.current = { k0, cw, ch, offY, w: box?.w ?? 0, h: box?.h ?? 0 };
  }, [k0, cw, ch, offY, box]);

  const clamp = (s: number, tx: number, ty: number) => {
    const g = geo.current;
    const cs = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, s));
    const mx = Math.max(0, (g.cw * cs - g.w) / 2);
    const my = Math.max(0, (g.ch * cs - g.h) / 2);
    return {
      s: cs,
      tx: Math.min(mx, Math.max(-mx, tx)),
      ty: Math.min(my, Math.max(-my, ty)),
    };
  };
  const apply = (s: number, tx: number, ty: number) => {
    const v = clamp(s, tx, ty);
    view.current = v;
    anim.s.setValue(v.s);
    anim.tx.setValue(v.tx);
    anim.ty.setValue(v.ty);
  };
  const frame = () => {
    // Opens zoomed in on the pitch, not on the sky above it.
    const g = geo.current;
    const pitchMidY = (PITCH[0][1] + PITCH[3][1]) / 2;
    apply(START_ZOOM, 0, -(pitchMidY - (CANVAS.originY + CANVAS.height / 2)) * g.k0 * START_ZOOM);
  };
  useEffect(() => {
    geo.current = { k0, cw, ch, offY, w: box?.w ?? 0, h: box?.h ?? 0 };
    if (box) frame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box?.w, box?.h, resetKey]);

  /* touch: container coordinates -> the artwork's units */
  const toCanvas = (x: number, y: number) => {
    const g = geo.current;
    const v = view.current;
    const px = g.cw / 2 + (x - g.cw / 2 - v.tx) / v.s;
    const py = g.ch / 2 + (y - g.offY - g.ch / 2 - v.ty) / v.s;
    return { x: px / g.k0 + CANVAS.originX, y: py / g.k0 + CANVAS.originY };
  };

  const gesture = useRef<{
    mode: 'none' | 'wipe' | 'pinch';
    lx: number;
    ly: number;
    dist: number;
    s: number;
    px: number;
    py: number;
  }>({ mode: 'none', lx: 0, ly: 0, dist: 0, s: 1, px: 0, py: 0 });

  const wipeAt = (x: number, y: number) => {
    const v = view.current;
    const r = BRUSH_DP / (geo.current.k0 * v.s);
    const removed = wipe(cells, x, y, r, 0.1);
    if (removed > 0) {
      unpaid.current += removed * DOLLARS_PER_LEVEL;
      dirty.current = true;
    }
  };

  const startFrom = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches;
    const g = gesture.current;
    if (t.length >= 2) {
      const a = t[0];
      const b = t[1];
      const mx = (a.locationX + b.locationX) / 2;
      const my = (a.locationY + b.locationY) / 2;
      const p = toCanvas(mx, my);
      g.mode = 'pinch';
      g.dist = Math.hypot(a.locationX - b.locationX, a.locationY - b.locationY) || 1;
      g.s = view.current.s;
      g.px = p.x;
      g.py = p.y;
    } else if (t.length === 1) {
      const p = toCanvas(t[0].locationX, t[0].locationY);
      g.mode = 'wipe';
      g.lx = p.x;
      g.ly = p.y;
      wipeAt(p.x, p.y);
    } else {
      g.mode = 'none';
    }
  };

  // The handlers only touch refs when a finger moves, never while drawing, so the rule about refs in render does not apply.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: startFrom,
      onPanResponderMove: (e) => {
        const t = e.nativeEvent.touches;
        const g = gesture.current;
        if ((t.length >= 2 && g.mode !== 'pinch') || (t.length === 1 && g.mode === 'pinch')) return startFrom(e);
        if (g.mode === 'wipe' && t.length === 1) {
          const p = toCanvas(t[0].locationX, t[0].locationY);
          const dist = Math.hypot(p.x - g.lx, p.y - g.ly);
          const steps = Math.max(1, Math.ceil(dist / 5));
          for (let i = 1; i <= steps; i++) wipeAt(g.lx + ((p.x - g.lx) * i) / steps, g.ly + ((p.y - g.ly) * i) / steps);
          g.lx = p.x;
          g.ly = p.y;
        } else if (g.mode === 'pinch' && t.length >= 2) {
          const a = t[0];
          const b = t[1];
          const d = Math.hypot(a.locationX - b.locationX, a.locationY - b.locationY) || 1;
          const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (g.s * d) / g.dist));
          const mx = (a.locationX + b.locationX) / 2;
          const my = (a.locationY + b.locationY) / 2;
          // Keep the point that started under the fingers under them now.
          const geoNow = geo.current;
          const lx = (g.px - CANVAS.originX) * geoNow.k0;
          const ly = (g.py - CANVAS.originY) * geoNow.k0;
          apply(s, mx - geoNow.cw / 2 - s * (lx - geoNow.cw / 2), my - geoNow.offY - geoNow.ch / 2 - s * (ly - geoNow.ch / 2));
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

  /* mud returns, and what the wiping earned is handed over in small batches */
  useEffect(() => {
    const id = setInterval(() => {
      grow(cells, 3, 0.25);
      dirty.current = true;
    }, GROW_EVERY_MS);
    return () => clearInterval(id);
  }, [cells]);
  useEffect(() => {
    let lastClean = -1;
    const id = setInterval(() => {
      if (dirty.current) {
        dirty.current = false;
        setQ((prev) => {
          let changed = false;
          const next = cells.map((c, i) => {
            const v = quantise(c.level);
            if (v !== prev[i]) changed = true;
            return v;
          });
          return changed ? next : prev;
        });
        const clean = cleanliness(cells);
        if (Math.abs(clean - lastClean) >= 0.01) {
          lastClean = clean;
          onCleanRef.current?.(clean);
        }
      }
      if (unpaid.current >= 0.01) {
        const pay = unpaid.current;
        unpaid.current = 0;
        onEarnRef.current(pay);
      }
    }, 120);
    return () => {
      clearInterval(id);
      if (unpaid.current > 0) onEarnRef.current(unpaid.current);
      unpaid.current = 0;
    };
  }, [cells]);

  const ownedSet = new Set(owned);
  const pieces = PIECES.filter((p) => ownedSet.has(p.id));
  const surface = pieces.filter((p) => SURFACE.has(p.id));
  const standing = pieces.filter((p) => !SURFACE.has(p.id));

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
          left: (l.x - CANVAS.originX) * k0,
          top: (l.y - CANVAS.originY) * k0,
          width: l.width * k0,
          height: l.height * k0,
        }}
      />
    );
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox((b) => (b && b.w === width && b.h === height ? b : { w: width, h: height }));
  };

  return (
    <View style={styles.root} onLayout={onLayout} {...responder.panHandlers}>
      {box ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            top: offY,
            width: cw,
            height: ch,
            transform: [{ translateX: anim.tx }, { translateY: anim.ty }, { scale: anim.s }],
          }}
        >
          {layer('base')}
          {surface.map((p) => layer(p.id))}
          <Svg width={cw} height={ch} viewBox={`${CANVAS.originX} ${CANVAS.originY} ${CANVAS.width} ${CANVAS.height}`} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="mud" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#5b3d22" stopOpacity="0.95" />
                <Stop offset="0.65" stopColor="#4a2f19" stopOpacity="0.85" />
                <Stop offset="1" stopColor="#4a2f19" stopOpacity="0" />
              </RadialGradient>
              <ClipPath id="pitchClip">
                <Polygon points={pitchPoints} />
              </ClipPath>
            </Defs>
            <G clipPath="url(#pitchClip)">
              {cells.map((c, i) => (
                <Blob key={i} cx={c.cx} cy={c.cy} q={q[i] ?? 0} seed={i} />
              ))}
            </G>
          </Svg>
          {standing.map((p) => layer(p.id))}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: '#8ccbf5' },
});
