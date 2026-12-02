import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

/**
 * A competition's logo, from the provider's image address built from its id, cached on the phone.
 * It sits on a white rounded tile: many logos are dark or thin and vanish on a dark screen without one.
 */
export function LeagueLogo({ id, size = 24 }: { id: number; size?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.25 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image
        source={{ uri: `https://media.api-sports.io/football/leagues/${id}.png` }}
        style={{ width: size * 0.78, height: size * 0.78 }}
        contentFit="contain"
        cachePolicy="disk"
        transition={150}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
});
