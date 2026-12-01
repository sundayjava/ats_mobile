import Svg, { Circle, G, Path } from 'react-native-svg';

import { GOALS, LINES, type Shape, SPOTS, stripe, STRIPE_COUNT } from '@/features/xi/lib/pitch';
import type { Projector } from '@/features/xi/lib/projection';
import type { PitchColours } from '@/features/xi/lib/style';

/** One shape as path text, closed or not. */
const trace = (camera: Projector, shape: Shape, close: boolean) =>
  shape
    .map(([x, y], i) => {
      const p = camera.projectWorld(x, y);
      return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join('') + (close ? 'Z' : '');

/**
 * The pitch in perspective, drawn from the same camera the players are placed by.
 *
 * It is a handful of shapes, not dozens: all the light stripes are ONE path, all the
 * dark ones another, all the markings a third. Every move of a finger redraws this,
 * and each separate shape is separate work for the phone, so twelve stripes, eight
 * lines and two goals as twenty-two shapes made the board stutter on an ordinary phone.
 * `top` is where the pitch's area begins on the board.
 */
export function PitchSvg({
  camera,
  width,
  height,
  top,
  colours,
}: {
  camera: Projector;
  width: number;
  height: number;
  top: number;
  colours: PitchColours;
}) {
  const light: string[] = [];
  const dark: string[] = [];
  for (let i = 0; i < STRIPE_COUNT; i++) (i % 2 === 0 ? light : dark).push(trace(camera, stripe(i), true));

  return (
    <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <G y={top}>
        {/* One solid pitch under the stripes, so no hairline of the background shows between two of them. */}
        <Path d={trace(camera, LINES[0]!, true)} fill={colours.stripeA} />
        <Path d={light.join('')} fill={colours.stripeA} />
        <Path d={dark.join('')} fill={colours.stripeB} />
        <Path
          d={LINES.map((shape) => trace(camera, shape, false)).join('')}
          fill="none"
          stroke={colours.line}
          strokeOpacity={0.85}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Path
          d={GOALS.map((shape) => trace(camera, shape, true)).join('')}
          fill={colours.line}
          fillOpacity={0.18}
          stroke={colours.line}
          strokeOpacity={0.9}
          strokeWidth={1.4}
        />
        {SPOTS.map(([x, y], i) => {
          const p = camera.projectWorld(x, y);
          return <Circle key={i} cx={p.x} cy={p.y} r={2.2 * p.scale} fill={colours.line} fillOpacity={0.9} />;
        })}
      </G>
    </Svg>
  );
}
