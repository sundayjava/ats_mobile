import { useId } from 'react';
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg';

import { ICONS, type IconName, type Node } from './icons/data';

const draw = (node: Node, key: number, props: Record<string, string | number>) => {
  const [tag, attrs] = node;
  const merged = { ...props, ...attrs };
  if (tag === 'circle') return <Circle key={key} {...(merged as object)} />;
  if (tag === 'rect') return <Rect key={key} {...(merged as object)} />;
  return <Path key={key} {...(merged as object)} />;
};

/**
 * An icon from the app's one set. Outlined by default; `solid` fills it, for a selected tab,
 * a followed star or a switched-on bell, so state reads at a glance without a colour alone.
 * It takes the colour it is given, so it follows light and dark mode.
 */
export function Icon({ name, size = 22, color, solid = false, strokeWidth = 2 }: { name: IconName; size?: number; color: string; solid?: boolean; strokeWidth?: number }) {
  const id = useId().replace(/\W/g, '');
  const shape = ICONS[name];
  const cut = 'cut' in shape ? shape.cut : undefined;
  const stroke = { stroke: color, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {solid && cut ? (
        <>
          <Defs>
            <Mask id={id} x="0" y="0" width="24" height="24" maskUnits="userSpaceOnUse">
              <Rect x="0" y="0" width="24" height="24" fill="white" />
              {cut.map((node, i) => draw(node, i, { stroke: 'black', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }))}
            </Mask>
          </Defs>
          <G mask={`url(#${id})`}>{shape.nodes.filter((node) => node[2]).map((node, i) => draw(node, i, { ...stroke, fill: color }))}</G>
        </>
      ) : (
        shape.nodes.map((node, i) => draw(node, i, solid && node[2] ? { ...stroke, fill: color } : stroke))
      )}
    </Svg>
  );
}
