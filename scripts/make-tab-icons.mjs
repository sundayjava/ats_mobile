// Draws the tab bar's picture files (outline and filled) from the same icon data the screens use.
// Run after changing src/components/icons/data.ts:  node scripts/make-tab-icons.mjs
// It needs `sharp`, which is not an app dependency: point SHARP_PATH at any copy of it.
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sharp = createRequire(import.meta.url)(process.env.SHARP_PATH ?? 'sharp');

// Read the data file as text and evaluate its object, so there is one source of truth and no build step.
const source = readFileSync(path.join(root, 'src/components/icons/data.ts'), 'utf8');
const body = source.slice(source.indexOf('export const ICONS = ') + 'export const ICONS = '.length, source.indexOf('} as const satisfies') + 1);
// The shared path constants declared above the object are carried along.
const helpers = source.slice(source.indexOf('const ball'), source.indexOf('export const ICONS'));
const ICONS = new Function(`${helpers}; return (${body})`)();

const attrs = (o) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
const el = ([tag, a], extra) => `<${tag} ${attrs({ ...extra, ...a })}/>`;
const stroke = (color, fill = 'none') => ({ stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill });

function svg(shape, solid) {
  const color = '#000';
  if (solid && shape.cut) {
    const cuts = shape.cut.map((n) => el(n, { stroke: 'black', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' })).join('');
    const filled = shape.nodes.filter((n) => n[2]).map((n) => el(n, stroke(color, color))).join('');
    return `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="white"/>${cuts}</mask><g mask="url(#m)">${filled}</g>`;
  }
  return shape.nodes.map((n) => el(n, solid && n[2] ? stroke(color, color) : stroke(color))).join('');
}

const TABS = { matches: 'football', news: 'news', tables: 'table', teams: 'shield', me: 'user' };
const out = path.join(root, 'assets/tab-icons');
mkdirSync(out, { recursive: true });
for (const [tab, icon] of Object.entries(TABS)) {
  for (const solid of [false, true]) {
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96">${svg(ICONS[icon], solid)}</svg>`;
    await sharp(Buffer.from(xml)).png().toFile(path.join(out, `${tab}${solid ? '-filled' : ''}.png`));
  }
}
console.log('tab icons written');
