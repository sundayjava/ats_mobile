import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, type GestureResponderEvent, type LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';

import { CANVAS, LAYERS, PIECES, PITCH } from './art/layers.generated';
import { type LitterItem, touched } from './litter';
import { Litter } from './litter-art';

/** The pieces that are painted onto the grass itself: rubbish lies over these, but under everything standing on the pitch. */
const SURFACE = new Set(['stripes', 'diamond', 'lines', 'logo', 'sprinklers']);
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const START_ZOOM = 2;
/** The brush, in dp on the screen, so it feels the same however far the stadium is zoomed. */
const BRUSH_DP = 16;

interface Props {
  owned: readonly string[];
  /** The rubbish lying on the pitch. */
  litter: readonly LitterItem[];
  /** Called with the ids of pieces the player has just swept up. */
  onPickUp: (ids: string[]) => void;
  /** Counts up each time the player asks to see the whole stadium again. */
  resetKey?: number;
}

/**
 * The player's stadium: the layered artwork, the rubbish on the pitch, and the touch handling.
 * One finger sweeps rubbish away; two fingers pinch to zoom and drag to move.
 */
export function StadiumView({ owned, litter, onPickUp, resetKey = 0 }: Props) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  /* where the stadium sits: scale s and offset (tx, ty) from centred; the base size fits the width */
  const k0 = box ? box.w / CANVAS.width : 1;
  const cw = box ? box.w : 0;
  const ch = CANVAS.height * k0;
  const offY = box ? (box.h - ch) / 2 : 0;
  const view = useRef({ s: START_ZOOM, tx: 0, ty: 0 });
  const [anim] = useState(() => ({ s: new Animated.Value(START_ZOOM), tx: new Animated.Value(0), ty: new Animated.Value(0) }));
  const geo = useRef({ k0, cw, ch, offY, w: 0, h: 0 });

  const litterRef = useRef(litter);
  const onPickUpRef = useRef(onPickUp);
  /** Pieces already reported, so a slow swipe over one does not report it twice. */
  const reported = useRef(new Set<string>());
  useEffect(() => {
    litterRef.current = litter;
    onPickUpRef.current = onPickUp;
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

  useEffect(() => {
    geo.current = { k0, cw, ch, offY, w: box?.w ?? 0, h: box?.h ?? 0 };
    if (!box) return;
    // Opens zoomed in on the pitch, not on the sky above it.
    const pitchMidY = (PITCH[0][1] + PITCH[3][1]) / 2;
    apply(START_ZOOM, 0, -(pitchMidY - (CANVAS.originY + CANVAS.height / 2)) * k0 * START_ZOOM);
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

  const gesture = useRef<{ mode: 'none' | 'sweep' | 'pinch'; lx: number; ly: number; dist: number; s: number; px: number; py: number }>({
    mode: 'none',
    lx: 0,
    ly: 0,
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
    const t = e.nativeEvent.touches;
    const g = gesture.current;
    if (t.length >= 2) {
      const a = t[0];
      const b = t[1];
      const p = toCanvas((a.locationX + b.locationX) / 2, (a.locationY + b.locationY) / 2);
      g.mode = 'pinch';
      g.dist = Math.hypot(a.locationX - b.locationX, a.locationY - b.locationY) || 1;
      g.s = view.current.s;
      g.px = p.x;
      g.py = p.y;
    } else if (t.length === 1) {
      const p = toCanvas(t[0].locationX, t[0].locationY);
      g.mode = 'sweep';
      g.lx = p.x;
      g.ly = p.y;
      const found: string[] = [];
      sweepAt(p.x, p.y, found);
      if (found.length) onPickUpRef.current(found);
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
        if (g.mode === 'sweep' && t.length === 1) {
          const p = toCanvas(t[0].locationX, t[0].locationY);
          const steps = Math.max(1, Math.ceil(Math.hypot(p.x - g.lx, p.y - g.ly) / 6));
          const found: string[] = [];
          for (let i = 1; i <= steps; i++) sweepAt(g.lx + ((p.x - g.lx) * i) / steps, g.ly + ((p.y - g.ly) * i) / steps, found);
          g.lx = p.x;
          g.ly = p.y;
          if (found.length) onPickUpRef.current(found);
        } else if (g.mode === 'pinch' && t.length >= 2) {
          const a = t[0];
          const b = t[1];
          const d = Math.hypot(a.locationX - b.locationX, a.locationY - b.locationY) || 1;
          const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (g.s * d) / g.dist));
          const mx = (a.locationX + b.locationX) / 2;
          const my = (a.locationY + b.locationY) / 2;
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
  const standing = pieces.filter((p) => !SURFACE.has(p.id));

  const layer = (id: string) => {
    const l = LAYERS[id];
    if (!l) return null;
    return (
      <Image
        key={id}
        source={l.source}
        contentFit="fill"
        style={{ position: 'absolute', left: (l.x - CANVAS.originX) * k0, top: (l.y - CANVAS.originY) * k0, width: l.width * k0, height: l.height * k0 }}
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
            {litter.map((i) => (
              <Litter key={i.id} kind={i.kind} x={i.x} y={i.y} angle={i.angle} />
            ))}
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
