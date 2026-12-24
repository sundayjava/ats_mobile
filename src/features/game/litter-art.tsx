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
