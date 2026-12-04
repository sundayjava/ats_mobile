import { memo, type ReactNode, useId } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { ClipPath, Defs, G, Mask, Path } from 'react-native-svg';

import { ZIGZAG_FIRST_PATH, ZIGZAG_MASK_PATH, ZIGZAG_MASKED_PATH, ZIGZAG_REST_PATHS, ZIGZAG_VIEWBOX } from '@/constants/zigzag-paths';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

/**
 * The zigzag artwork behind a screen's header, as on the website's league, team, player and match headers.
 * Purely decorative: it sits behind the content, ignores touches, is hidden from screen readers, and is drawn
 * very faintly (3% in the light theme, 8% in the dark) in the theme's own text colour.
 *
 * The clip and mask ids are per instance: two copies sharing an id make the second resolve to the first's.
 */
const ZigzagArt = memo(function ZigzagArt() {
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
});

/** The height of the back bar under the status bar, which the screens draw themselves. */
const BAR_HEIGHT = 52;

/**
 * Behind the status bar and the back bar: the card's colour with the top of the zigzag, so the header
 * seems to start at the very top of the screen. Place it first in the screen; the bar sits over it.
 */
export function ZigzagBand() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.band, { height: insets.top + BAR_HEIGHT, backgroundColor: theme.backgroundElement }]}>
      <ZigzagArt />
    </View>
  );
}

/**
 * A screen's header, edge to edge, on the theme's card colour with the zigzag behind it. The artwork is
 * drawn from the top of the screen (it is lifted by the height of the band above it), so the band and the
 * header are one picture. Pass the header's own layout (row, gaps, padding) as `style`.
 */
export function ZigzagHeader({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: -(insets.top + BAR_HEIGHT) }]}>
        <ZigzagArt />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  band: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  card: { overflow: 'hidden' },
});
