import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { playerPhoto } from '@/features/xi/api';
import { shortenName } from '@/features/xi/lib/names';
import { textShadowFor } from '@/features/xi/lib/style';
import { Icon } from '@/components/icon';

/** The name under a player, in the board's names colour, small enough that a long name doesn't crowd its neighbour. */
const nameSize = (diameter: number) => Math.max(8, Math.round(diameter * 0.2));

/**
 * One player on the board: his photo in a round white plate (amber while he is
 * the one selected), his name under it, and a remove button while selected. An
 * initial stands in until the photo loads, and if it never does.
 */
function PlayerTokenBase({
  name,
  id,
  diameter,
  selected,
  namesColour,
  onRemove,
  photo,
}: {
  name: string;
  id: number;
  diameter: number;
  selected: boolean;
  namesColour: string;
  onRemove: () => void;
  /** An uploaded picture's address, if the player has one instead of the provider's. */
  photo?: string;
}) {
  const [failed, setFailed] = useState(false);
  const size = nameSize(diameter);
  const label = shortenName((text) => text.length * size * 0.66, name, diameter * 2.1);

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View
        style={[
          styles.plate,
          { width: diameter, height: diameter, borderRadius: diameter / 2 },
          selected && { borderColor: '#fcd34d' },
        ]}>
        {failed ? (
          <View style={[styles.fallback, { borderRadius: diameter / 2 }]}>
            <Text style={[styles.initial, { fontSize: diameter * 0.4 }]}>{name.trim().charAt(0).toUpperCase() || '?'}</Text>
          </View>
        ) : (
          <Image
            source={{ uri: photo ?? playerPhoto(id) }}
            style={{ width: '100%', height: '100%', borderRadius: diameter / 2 }}
            contentFit="cover"
            contentPosition="top"
            cachePolicy="disk"
            onError={() => setFailed(true)}
          />
        )}
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.name,
          { color: namesColour, fontSize: size, textShadowColor: textShadowFor(namesColour), width: diameter * 2.4 },
        ]}>
        {label}
      </Text>
      {selected && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name}`}
          onPress={onRemove}
          hitSlop={10}
          style={[styles.remove, { right: -2, top: -4 }]}>
          <Icon name="close" size={13} color="#fff" strokeWidth={3} />
        </Pressable>
      )}
    </View>
  );
}

export const PlayerToken = memo(PlayerTokenBase);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  plate: { borderWidth: 2.5, borderColor: '#ffffff', backgroundColor: '#e5e7eb', overflow: 'hidden' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#d4d4d8' },
  initial: { fontWeight: '800', color: '#52525b' },
  name: {
    marginTop: 2,
    textAlign: 'center',
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  remove: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: { color: '#fff', fontSize: 12, lineHeight: 14, fontWeight: '800' },
});
