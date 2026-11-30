import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

/** A club's badge, from the provider's image address built from its id. Cached on the phone by expo-image. */
export function Crest({ id, size = 28 }: { id: number; size?: number }) {
  return (
    <Image
      source={{ uri: `https://media.api-sports.io/football/teams/${id}.png` }}
      style={{ width: size, height: size }}
      contentFit="contain"
      cachePolicy="disk"
      accessibilityElementsHidden
      transition={150}
    />
  );
}

export const crestStyles = StyleSheet.create({});
