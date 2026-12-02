import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';

/** A country's flag from the provider's address (an SVG); a globe where it has none (World) or it has not loaded. */
export function Flag({ uri, size = 30 }: { uri: string | null; size?: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.backgroundSelected }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" /> : <Icon name="globe" size={size * 0.6} color={theme.textSecondary} />}
    </View>
  );
}

const styles = StyleSheet.create({ box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' } });
