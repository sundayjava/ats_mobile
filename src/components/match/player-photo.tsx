import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

const initials = (name: string | null) =>
  (name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

/** A player's photo from the provider's address, over their initials, which show for the one in nine with no id or no photo. */
export function PlayerPhoto({ id, name, size, radius = 10, ring }: { id: number | null; name: string | null; size: number; radius?: number; ring?: string }) {
  return (
    <View
      style={[
        styles.box,
        { width: size, height: size, borderRadius: radius },
        ring ? { borderWidth: 2, borderColor: ring } : null,
      ]}>
      <Text style={[styles.initials, { fontSize: size * 0.32 }]}>{initials(name)}</Text>
      {id ? (
        <Image
          source={{ uri: `https://media.api-sports.io/football/players/${id}.png` }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="disk"
          accessibilityElementsHidden
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(128,128,128,0.35)' },
  initials: { color: '#fff', fontWeight: '700' },
});
