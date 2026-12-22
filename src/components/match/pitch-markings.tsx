import { useMemo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { type Frame, pitchShapes } from '@/features/match/perspective';

const LINE = 'rgba(255,255,255,0.7)';

/** The tilted pitch's stripes, lines and spots, drawn in `frame`. Sits on any background colour, because it only uses white. */
export function PitchMarkings({ frame, width, height }: { frame: Frame; width: number; height: number }) {
  const shapes = useMemo(() => pitchShapes(frame), [frame]);
  return (
    <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <Path d={shapes.stripes} fill="#fff" fillOpacity={0.06} />
      <Path d={shapes.lines} fill="none" stroke={LINE} strokeWidth={1.3} strokeLinejoin="round" />
      {shapes.spots.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={1.8 * p.scale} fill={LINE} />
      ))}
    </Svg>
  );
}
