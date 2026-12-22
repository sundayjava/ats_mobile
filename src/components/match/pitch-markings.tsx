import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * A pitch's markings seen from above, in metres on a 68 wide by 85 long window: the goal line (the keeper's end) near the bottom
 * with its two boxes, spot and arc, and the halfway line and centre circle above. `slice` fills the space without squashing the circle.
 * Light stripes are drawn in white at low strength, so it sits on any background colour.
 */
const GOAL_LINE = 76;
const HALF = GOAL_LINE - 52.5;
const LINE = 'rgba(255,255,255,0.55)';

export function PitchMarkings() {
  const arcDx = Math.sqrt(9.15 ** 2 - 5.5 ** 2);
  const boxTop = GOAL_LINE - 16.5;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 68 85" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      {Array.from({ length: 9 }, (_, i) => (i % 2 === 0 ? <Rect key={i} x={0} y={i * 9.5} width={68} height={9.5} fill="#fff" fillOpacity={0.05} /> : null))}
      <Path
        d={`M2 ${HALF} V${GOAL_LINE} H66 V${HALF} Z M2 ${HALF} H66`}
        fill="none"
        stroke={LINE}
        strokeWidth={0.45}
        strokeLinejoin="round"
      />
      <Circle cx={34} cy={HALF} r={9.15} fill="none" stroke={LINE} strokeWidth={0.45} />
      <Circle cx={34} cy={HALF} r={0.6} fill={LINE} />
      <Path d={`M13.85 ${GOAL_LINE} V${boxTop} H54.15 V${GOAL_LINE}`} fill="none" stroke={LINE} strokeWidth={0.45} />
      <Path d={`M24.84 ${GOAL_LINE} V${GOAL_LINE - 5.5} H43.16 V${GOAL_LINE}`} fill="none" stroke={LINE} strokeWidth={0.45} />
      <Path d={`M${34 - arcDx} ${boxTop} A9.15 9.15 0 0 1 ${34 + arcDx} ${boxTop}`} fill="none" stroke={LINE} strokeWidth={0.45} />
      <Circle cx={34} cy={GOAL_LINE - 11} r={0.6} fill={LINE} />
      <Path d={`M29 ${GOAL_LINE} V${GOAL_LINE + 1.6} H39 V${GOAL_LINE}`} fill="#fff" fillOpacity={0.12} stroke={LINE} strokeWidth={0.4} />
    </Svg>
  );
}
