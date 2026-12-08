/**
 * The app's icons, drawn once as plain data on a 24-point grid (the same style as the website's):
 * outlined by default, FILLED when `solid` is asked for (selected tabs, a followed star).
 * The tab bar's picture files are generated from this same data (scripts/make-tab-icons.mjs),
 * so a tab icon and the icon in a screen can never drift apart.
 *
 * A node is `[tag, attributes, fillsWhenSolid?]`. Solid draws the flagged shapes filled and
 * cuts the `cut` shapes out of them (the lines inside the ball, the head in the profile).
 */
export type Node = readonly [tag: 'path' | 'circle' | 'rect', attrs: Record<string, string | number>, fills?: true];

export interface IconShape {
  nodes: readonly Node[];
  /** Cut out of the filled shapes when solid. Drawn as strokes unless `fill` is in its attributes. */
  cut?: readonly Node[];
}

const ball = 'm12 8 3.8 2.8-1.5 4.4H9.7l-1.5-4.4L12 8z';
const seams = 'M12 8V2M15.8 10.8l5.7-1.8M14.3 15.2l3.2 4.8M9.7 15.2 6.5 20M8.2 10.8 2.5 9';

export const ICONS = {
  football: {
    nodes: [['circle', { cx: 12, cy: 12, r: 10 }, true], ['path', { d: ball }], ['path', { d: seams }]],
    cut: [['path', { d: ball }], ['path', { d: seams }]],
  },
  news: {
    nodes: [
      ['path', { d: 'M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2' }, true],
      ['path', { d: 'M18 14h-8' }],
      ['path', { d: 'M15 18h-5' }],
      ['path', { d: 'M10 6h8v4h-8V6Z' }],
    ],
    cut: [['path', { d: 'M18 14h-8' }], ['path', { d: 'M15 18h-5' }], ['path', { d: 'M10 6h8v4h-8V6Z' }]],
  },
  table: {
    nodes: [
      ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 3 }, true],
      ['path', { d: 'M3 9h18' }],
      ['path', { d: 'M3 15h18' }],
      ['path', { d: 'M9 9v12' }],
    ],
    cut: [['path', { d: 'M3 9h18' }], ['path', { d: 'M3 15h18' }], ['path', { d: 'M9 9v12' }]],
  },
  shirt: {
    nodes: [['path', { d: 'M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z' }, true]],
  },
  user: {
    nodes: [
      ['circle', { cx: 12, cy: 12, r: 10 }, true],
      ['circle', { cx: 12, cy: 10, r: 3 }],
      ['path', { d: 'M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662' }],
    ],
    cut: [['circle', { cx: 12, cy: 10, r: 3, fill: 'black' }], ['path', { d: 'M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662', fill: 'black' }]],
  },
  globe: {
    nodes: [['circle', { cx: 12, cy: 12, r: 10 }, true], ['path', { d: 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20' }], ['path', { d: 'M2 12h20' }]],
    cut: [['path', { d: 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20' }], ['path', { d: 'M2 12h20' }]],
  },
  play: {
    nodes: [['circle', { cx: 12, cy: 12, r: 10 }, true], ['path', { d: 'm10 8 6 4-6 4z' }]],
    cut: [['path', { d: 'm10 8 6 4-6 4z', fill: 'black' }]],
  },
  trophy: {
    nodes: [
      ['path', { d: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6' }],
      ['path', { d: 'M18 9h1.5a2.5 2.5 0 0 0 0-5H18' }],
      ['path', { d: 'M4 22h16' }],
      ['path', { d: 'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22' }],
      ['path', { d: 'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22' }],
      ['path', { d: 'M18 2H6v7a6 6 0 0 0 12 0V2Z' }, true],
    ],
  },
  shield: {
    nodes: [['path', { d: 'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z' }, true]],
  },
  info: {
    nodes: [['circle', { cx: 12, cy: 12, r: 10 }, true], ['path', { d: 'M12 16v-4' }], ['path', { d: 'M12 8h.01' }]],
    cut: [['path', { d: 'M12 16v-4' }], ['path', { d: 'M12 8h.01' }]],
  },
  camera: {
    nodes: [['path', { d: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z' }, true], ['circle', { cx: 12, cy: 13, r: 3 }]],
    cut: [['circle', { cx: 12, cy: 13, r: 3 }]],
  },
  star: {
    nodes: [['path', { d: 'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z' }, true]],
  },
  bell: {
    nodes: [['path', { d: 'M10.268 21a2 2 0 0 0 3.464 0' }], ['path', { d: 'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326' }, true]],
  },
  bellOff: {
    nodes: [['path', { d: 'M10.268 21a2 2 0 0 0 3.464 0' }], ['path', { d: 'M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742' }], ['path', { d: 'm2 2 20 20' }], ['path', { d: 'M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05' }]],
  },
  clock: {
    nodes: [['circle', { cx: 12, cy: 12, r: 10 }, true], ['path', { d: 'M12 6v6l4 2' }]],
    cut: [['path', { d: 'M12 6v6l4 2' }]],
  },
  search: { nodes: [['circle', { cx: 11, cy: 11, r: 8 }], ['path', { d: 'm21 21-4.3-4.3' }]] },
  menu: { nodes: [['path', { d: 'M4 6h16' }], ['path', { d: 'M4 12h16' }], ['path', { d: 'M4 18h16' }]] },
  close: { nodes: [['path', { d: 'M18 6 6 18' }], ['path', { d: 'm6 6 12 12' }]] },
  check: { nodes: [['path', { d: 'M20 6 9 17l-5-5' }]] },
  plus: { nodes: [['path', { d: 'M5 12h14' }], ['path', { d: 'M12 5v14' }]] },
  minus: { nodes: [['path', { d: 'M5 12h14' }]] },
  up: { nodes: [['path', { d: 'm18 15-6-6-6 6' }]] },
  down: { nodes: [['path', { d: 'm6 9 6 6 6-6' }]] },
  left: { nodes: [['path', { d: 'm15 18-6-6 6-6' }]] },
  right: { nodes: [['path', { d: 'm9 18 6-6-6-6' }]] },
  rotateLeft: { nodes: [['path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }], ['path', { d: 'M3 3v5h5' }]] },
  rotateRight: { nodes: [['path', { d: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8' }], ['path', { d: 'M21 3v5h-5' }]] },
  reset: {
    nodes: [['path', { d: 'M8 3H5a2 2 0 0 0-2 2v3' }], ['path', { d: 'M21 8V5a2 2 0 0 0-2-2h-3' }], ['path', { d: 'M3 16v3a2 2 0 0 0 2 2h3' }], ['path', { d: 'M16 21h3a2 2 0 0 0 2-2v-3' }]],
  },
  share: {
    nodes: [['path', { d: 'M12 2v13' }], ['path', { d: 'm16 6-4-4-4 4' }], ['path', { d: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8' }]],
  },
  users: { nodes: [['path', { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' }], ['circle', { cx: 9, cy: 7, r: 4 }], ['path', { d: 'M22 21v-2a4 4 0 0 0-3-3.87' }], ['path', { d: 'M16 3.13a4 4 0 0 1 0 7.75' }]] },
  external: { nodes: [['path', { d: 'M15 3h6v6' }], ['path', { d: 'M10 14 21 3' }], ['path', { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' }]] },
  swap: { nodes: [['path', { d: 'm16 3 4 4-4 4' }], ['path', { d: 'M20 7H4' }], ['path', { d: 'm8 21-4-4 4-4' }], ['path', { d: 'M4 17h16' }]] },
  sun: {
    nodes: [['circle', { cx: 12, cy: 12, r: 4 }, true], ['path', { d: 'M12 2v2' }], ['path', { d: 'M12 20v2' }], ['path', { d: 'm4.93 4.93 1.41 1.41' }], ['path', { d: 'm17.66 17.66 1.41 1.41' }], ['path', { d: 'M2 12h2' }], ['path', { d: 'M20 12h2' }], ['path', { d: 'm6.34 17.66-1.41 1.41' }], ['path', { d: 'm19.07 4.93-1.41 1.41' }]],
  },
  moon: { nodes: [['path', { d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' }, true]] },
  phone: { nodes: [['rect', { x: 5, y: 2, width: 14, height: 20, rx: 2, ry: 2 }, true], ['path', { d: 'M12 18h.01' }]] },
  tv: { nodes: [['rect', { x: 2, y: 7, width: 20, height: 15, rx: 2 }, true], ['path', { d: 'm17 2-5 5-5-5' }]] },
  language: { nodes: [['path', { d: 'm5 8 6 6' }], ['path', { d: 'm4 14 6-6 2-3' }], ['path', { d: 'M2 5h12' }], ['path', { d: 'M7 2h1' }], ['path', { d: 'm22 22-5-10-5 10' }], ['path', { d: 'M14 18h6' }]] },
} as const satisfies Record<string, IconShape>;

export type IconName = keyof typeof ICONS;
