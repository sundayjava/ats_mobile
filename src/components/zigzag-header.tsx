import { type ReactNode, useId } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, Mask, Path } from 'react-native-svg';

import { ZIGZAG_FIRST_PATH, ZIGZAG_MASK_PATH, ZIGZAG_MASKED_PATH, ZIGZAG_REST_PATHS, ZIGZAG_VIEWBOX } from '@/constants/zigzag-paths';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

/**
 * The zigzag artwork behind a screen's header, as on the website's league, team, player and match headers.
 * Purely decorative: it sits behind the content, ignores touches, is hidden from screen readers, and is drawn
 * very faintly (3% in the light theme, 8% in the dark) in the theme's own text colour.
 *
 * The clip and mask ids are per instance: two copies sharing an id make the second resolve to the first's.
 */
function ZigzagArt() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clipId = `zz-clip-${uid}`;
  const maskId = `zz-mask-${uid}`;
  const colour = theme.text;

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={ZIGZAG_VIEWBOX}
      preserveAspectRatio="xMidYMin slice"
      opacity={scheme === 'dark' ? 0.08 : 0.03}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Defs>
        <ClipPath id={clipId}>
          <Path d="M0 0h640v690H0z" fill="#fff" />
        </ClipPath>
        <Mask id={maskId} maskUnits="userSpaceOnUse" x={-4} y={501} width={552} height={630}>
          <Path d={ZIGZAG_MASK_PATH} fill="#fff" />
        </Mask>
      </Defs>
      <G clipPath={`url(#${clipId})`}>
        <Path d={ZIGZAG_FIRST_PATH} fill={colour} />
        <G mask={`url(#${maskId})`}>
          <Path d={ZIGZAG_MASKED_PATH} fill={colour} />
        </G>
        {ZIGZAG_REST_PATHS.map((d, i) => (
          <Path key={i} d={d} fill={colour} />
        ))}
      </G>
    </Svg>
  );
}

/**
 * A screen's header: its content on a rounded card in the theme's own tone, with the zigzag behind it.
 * Pass the header's own layout (row, gaps, padding) as `style`.
 */
export function ZigzagHeader({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <ZigzagArt />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, overflow: 'hidden', marginHorizontal: Spacing.three, marginTop: Spacing.one },
});
