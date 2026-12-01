import Svg, { Circle, G, Polygon, Polyline } from 'react-native-svg';

import { GOALS, LINES, type Shape, SPOTS, stripe, STRIPE_COUNT } from '@/features/xi/lib/pitch';
import type { Projector } from '@/features/xi/lib/projection';
import type { PitchColours } from '@/features/xi/lib/style';

const points = (camera: Projector, shape: Shape) =>
  shape
    .map(([x, y]) => {
      const p = camera.projectWorld(x, y);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

/**
 * The pitch in perspective: stripes, markings and both goals, drawn from the same
 * camera the players are placed by, so a player stands exactly where the grass is.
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
  return (
    <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <G y={top}>
        {/* One solid pitch under the stripes, so no hairline of the background shows between two of them. */}
        <Polygon points={points(camera, LINES[0]!)} fill={colours.stripeA} />

        {Array.from({ length: STRIPE_COUNT }, (_, i) => (
          <Polygon key={i} points={points(camera, stripe(i))} fill={i % 2 === 0 ? colours.stripeA : colours.stripeB} />
        ))}

        {LINES.map((shape, i) => (
          <Polyline
            key={i}
            points={points(camera, shape)}
            fill="none"
            stroke={colours.line}
            strokeOpacity={0.85}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        ))}

        {SPOTS.map(([x, y], i) => {
          const p = camera.projectWorld(x, y);
          return <Circle key={i} cx={p.x} cy={p.y} r={2.2 * p.scale} fill={colours.line} fillOpacity={0.9} />;
        })}

        {GOALS.map((shape, i) => (
          <Polygon
            key={i}
            points={points(camera, shape)}
            fill={colours.line}
            fillOpacity={0.18}
            stroke={colours.line}
            strokeOpacity={0.9}
            strokeWidth={1.4}
          />
        ))}
      </G>
    </Svg>
  );
}
