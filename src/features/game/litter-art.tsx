import { memo } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { type LitterKind, sizeAt } from './litter';

/** Each piece of rubbish drawn in a box about 30 wide, centred on (0, 0). */
function Drawing({ kind }: { kind: LitterKind }) {
  switch (kind) {
    case 'bottle':
      return (
        <G>
          <Rect x={-6} y={-6} width={12} height={20} rx={4} fill="#9be3c0" opacity={0.92} stroke="#2f8a63" strokeWidth={1} />
          <Rect x={-3} y={-14} width={6} height={9} rx={2} fill="#9be3c0" opacity={0.92} stroke="#2f8a63" strokeWidth={1} />
          <Rect x={-3.5} y={-17} width={7} height={4} rx={1} fill="#e5322d" />
          <Rect x={-6} y={1} width={12} height={6} fill="#fff" opacity={0.9} />
          <Rect x={-4} y={-4} width={2} height={14} rx={1} fill="#fff" opacity={0.5} />
        </G>
      );
    case 'bag':
      return (
        <G>
          <Path d="M-12 12 q-6 -16 3 -22 q4 -4 9 0 q5 -4 9 0 q9 6 3 22 z" fill="#f4f7fa" opacity={0.92} stroke="#9aa7b4" strokeWidth={1} />
          <Path d="M-6 -10 q-2 -9 2 -9 M6 -10 q2 -9 -2 -9" stroke="#9aa7b4" strokeWidth={1.4} fill="none" />
          <Path d="M-6 -2 q4 6 2 12 M3 -4 q4 6 3 12" stroke="#cfd8e0" strokeWidth={1.2} fill="none" />
        </G>
      );
    case 'can':
      return (
        <G>
          <Rect x={-7} y={-10} width={14} height={21} rx={2} fill="#d32f2f" stroke="#7a1c1c" strokeWidth={1} />
          <Rect x={-7} y={-2} width={14} height={6} fill="#fff" opacity={0.9} />
          <Ellipse cx={0} cy={-10} rx={7} ry={2.4} fill="#c9d1d8" stroke="#7b858f" strokeWidth={0.8} />
          <Ellipse cx={0} cy={11} rx={7} ry={2.2} fill="#9aa3ad" />
          <Rect x={-5} y={-8} width={2} height={16} rx={1} fill="#fff" opacity={0.35} />
        </G>
      );
    case 'paper':
      return (
        <G>
          <Circle cx={0} cy={0} r={9} fill="#f1efe8" stroke="#b8b4a6" strokeWidth={1} />
          <Path d="M-6 -4 l5 3 l-3 5 M2 -6 l-1 6 l6 1 M-3 6 l4 -3 l3 5" stroke="#b8b4a6" strokeWidth={1} fill="none" />
        </G>
      );
    case 'cup':
      return (
        <G>
          <Path d="M-8 -9 h16 l-3.5 19 h-9z" fill="#fff" stroke="#9aa7b4" strokeWidth={1} />
          <Path d="M-6.8 -3 h13.6 l-.9 5 h-11.8z" fill="#e5322d" />
          <Ellipse cx={0} cy={-9} rx={8} ry={2.2} fill="#e9eef2" stroke="#9aa7b4" strokeWidth={0.8} />
        </G>
      );
    case 'crisps':
      return (
        <G>
          <Path
            d="M-11 -9 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l1 2 v16 l-3 2 l-3 -2 l-3 2 l-3 -2 l-3 2 l-3 -2 l-3 2 l-3 -2 z"
            fill="#ff9f1c"
            stroke="#b36b00"
            strokeWidth={1}
          />
          <Ellipse cx={0} cy={0} rx={6} ry={4.5} fill="#ffd166" />
          <Path d="M-4 0 q4 -4 8 0" stroke="#e5322d" strokeWidth={1.6} fill="none" />
        </G>
      );
    case 'peel':
      return (
        <G>
          <Path d="M-11 4 q-2 -12 8 -12 q-6 6 -2 12 z" fill="#ffd21f" stroke="#b8920a" strokeWidth={1} />
          <Path d="M11 4 q2 -12 -8 -12 q6 6 2 12 z" fill="#f5c400" stroke="#b8920a" strokeWidth={1} />
          <Path d="M-8 4 q8 8 16 0 q-8 3 -16 0 z" fill="#ffd21f" stroke="#b8920a" strokeWidth={1} />
          <Circle cx={0} cy={-8} r={1.6} fill="#6b4a12" />
        </G>
      );
    case 'newspaper':
      return (
        <G>
          <Rect x={-12} y={-9} width={24} height={18} rx={1} fill="#e6e3da" stroke="#9c9888" strokeWidth={1} />
          <Rect x={-9} y={-6} width={9} height={5} fill="#7b858f" />
          <Line x1={2} y1={-5} x2={9} y2={-5} stroke="#7b858f" strokeWidth={1.2} />
          <Line x1={2} y1={-2} x2={9} y2={-2} stroke="#7b858f" strokeWidth={1.2} />
          <Line x1={-9} y1={2} x2={9} y2={2} stroke="#7b858f" strokeWidth={1.2} />
          <Line x1={-9} y1={5} x2={6} y2={5} stroke="#7b858f" strokeWidth={1.2} />
        </G>
      );
    case 'box':
      return (
        <G>
          <Rect x={-12} y={-8} width={24} height={17} rx={1.5} fill="#c8975b" stroke="#8a6234" strokeWidth={1} />
          <Path d="M-12 -8 l5 -4 h14 l5 4" fill="#d9a96a" stroke="#8a6234" strokeWidth={1} />
          <Rect x={-4} y={-3} width={8} height={3} fill="#e8d3b0" />
          <Path d="M-9 3 h18" stroke="#8a6234" strokeWidth={1} />
        </G>
      );
    case 'wrapper':
      return (
        <G>
          <Ellipse cx={0} cy={0} rx={8} ry={5} fill="#ff6fa5" stroke="#b8336a" strokeWidth={1} />
          <Path d="M-8 0 l-6 -5 v10 z M8 0 l6 -5 v10 z" fill="#ff6fa5" stroke="#b8336a" strokeWidth={1} />
          <Path d="M-4 -2 l8 4" stroke="#fff" strokeWidth={1.6} />
        </G>
      );
    case 'ticket':
      return (
        <G>
          <Path d="M-12 -6 h24 v4 a2.5 2.5 0 0 0 0 5 v4 h-24 v-4 a2.5 2.5 0 0 0 0 -5 z" fill="#ffe08a" stroke="#b8920a" strokeWidth={1} />
          <Line x1={4} y1={-6} x2={4} y2={8} stroke="#b8920a" strokeWidth={1} strokeDasharray="2 2" />
          <Rect x={-9} y={-3} width={9} height={2.4} fill="#7b6a2a" />
          <Rect x={-9} y={1} width={6} height={2} fill="#7b6a2a" />
        </G>
      );
    case 'programme':
      return (
        <G>
          <Rect x={-9} y={-12} width={18} height={24} rx={1.5} fill="#1f7ae0" stroke="#124a8c" strokeWidth={1} />
          <Rect x={-6} y={-9} width={12} height={9} fill="#fff" opacity={0.92} />
          <Circle cx={0} cy={-4.5} r={3} fill="#e5322d" />
          <Line x1={-6} y1={4} x2={6} y2={4} stroke="#fff" strokeWidth={1.6} />
          <Line x1={-6} y1={7.5} x2={3} y2={7.5} stroke="#fff" strokeWidth={1.6} />
        </G>
      );
    case 'scarf':
      return (
        <G>
          <Path d="M-14 -3 q7 -6 14 0 q7 6 14 0 v7 q-7 6 -14 0 q-7 -6 -14 0 z" fill="#e5322d" stroke="#8a1b18" strokeWidth={1} />
          <Path d="M-9 -4 v7 M-3 -3 v7 M3 -1 v7 M9 -3 v7" stroke="#fff" strokeWidth={2.4} />
          <Path d="M-14 -3 l-2 -2 M-14 4 l-3 0 M14 -3 l2 -2 M14 4 l3 0" stroke="#8a1b18" strokeWidth={1.2} />
        </G>
      );
    case 'horn':
      return (
        <G>
          <Path d="M-13 3 l20 -8 v14 z" fill="#ffd21f" stroke="#b8920a" strokeWidth={1} />
          <Path d="M7 -6 q6 -1 9 -4 v20 q-3 -3 -9 -4 z" fill="#ff7a1a" stroke="#a84f08" strokeWidth={1} />
          <Rect x={-16} y={1} width={5} height={4} rx={1} fill="#555" />
        </G>
      );
    case 'popcorn':
      return (
        <G>
          <Circle cx={-5} cy={-8} r={4} fill="#fff6d6" stroke="#d8c88a" strokeWidth={0.8} />
          <Circle cx={0} cy={-11} r={4.4} fill="#fff6d6" stroke="#d8c88a" strokeWidth={0.8} />
          <Circle cx={5} cy={-8} r={4} fill="#fff6d6" stroke="#d8c88a" strokeWidth={0.8} />
          <Path d="M-9 -6 h18 l-3 18 h-12z" fill="#fff" stroke="#9aa7b4" strokeWidth={1} />
          <Path d="M-6.5 -6 l1.2 18 M-2 -6 l.4 18 M2.5 -6 l-.4 18 M7 -6 l-1.4 18" stroke="#e5322d" strokeWidth={2} />
        </G>
      );
    case 'sock':
      return (
        <G>
          <Path d="M-5 -12 h9 v13 l9 5 q3 5 -3 8 q-6 2 -9 -2 l-9 -6 z" fill="#f4f7fa" stroke="#9aa7b4" strokeWidth={1} />
          <Rect x={-5} y={-12} width={9} height={4} fill="#1f7ae0" />
          <Path d="M-5 -4 h9" stroke="#1f7ae0" strokeWidth={1.4} />
        </G>
      );
    case 'glove':
      return (
        <G>
          <Path
            d="M-8 12 v-12 l-3 -8 q0 -3 3 -2 l3 5 v-9 q0 -3 3 -3 q3 0 3 3 v8 v-9 q0 -3 3 -3 q3 0 3 3 v10 l3 -5 q2 -2 4 0 l-1 8 q-1 9 -6 14 z"
            fill="#2dd4a0"
            stroke="#127a5c"
            strokeWidth={1}
          />
          <Rect x={-8} y={9} width={16} height={5} rx={1} fill="#14171b" />
        </G>
      );
    case 'carton':
      return (
        <G>
          <Rect x={-7} y={-7} width={14} height={19} rx={1} fill="#ffd166" stroke="#b8860b" strokeWidth={1} />
          <Path d="M-7 -7 l7 -6 l7 6 z" fill="#f4a261" stroke="#b8860b" strokeWidth={1} />
          <Circle cx={0} cy={3} r={4} fill="#fff" />
          <Path d="M-3 3 q3 -4 6 0" stroke="#e5322d" strokeWidth={1.4} fill="none" />
          <Line x1={4} y1={-18} x2={8} y2={-8} stroke="#e5322d" strokeWidth={2} />
        </G>
      );
    case 'tape':
      return (
        <G>
          <Circle cx={0} cy={0} r={10} fill="#e0b84a" stroke="#8a6a12" strokeWidth={1} />
          <Path d="M-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" fill="#7a5a0a" />
          <Path d="M10 -2 l6 3 l-6 2z" fill="#e0b84a" stroke="#8a6a12" strokeWidth={0.8} />
        </G>
      );
    case 'flag':
      return (
        <G>
          <Line x1={-10} y1={13} x2={9} y2={-13} stroke="#c9d1d8" strokeWidth={1.8} />
          <Path d="M9 -13 q8 -2 8 6 q-6 3 -12 2 z" fill="#1fa65a" stroke="#0e6a37" strokeWidth={1} />
          <Path d="M10 -9 q4 -1 5 2" stroke="#fff" strokeWidth={1.4} fill="none" />
        </G>
      );
  }
}

/** One piece of rubbish lying on the grass, with a soft shadow, a little turn and a size that follows its depth. */
export const Litter = memo(function Litter({ kind, x, y, angle }: { kind: LitterKind; x: number; y: number; angle: number }) {
  const k = sizeAt(y) * 1.15;
  return (
    <G transform={`translate(${x} ${y}) scale(${k})`}>
      <Ellipse cx={1} cy={11} rx={13} ry={4} fill="#000" opacity={0.28} />
      <G transform={`rotate(${angle})`}>
        <Drawing kind={kind} />
      </G>
    </G>
  );
});
