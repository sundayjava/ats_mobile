import { Image } from 'expo-image';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, Spacing } from '@/constants/theme';
import type { BoardPlayer } from '@/features/xi/lib/board';
import { makeCustomPlayer, MAX_CUSTOM_NAME } from '@/features/xi/lib/customPlayer';
import { type Role, ROLE_LABEL } from '@/features/xi/lib/formations';
import { pickPlayerPhoto } from '@/features/xi/lib/pickPhoto';
import { useTheme } from '@/hooks/use-theme';

const ROLES: Role[] = ['GK', 'DEF', 'MID', 'ATT'];

/**
 * "Add your own player": a name, a position, a shirt number if wanted, and a
 * picture from the phone's gallery, cropped square. The position starts as the
 * spot that was tapped, if one was.
 */
export function CustomPlayerForm({
  visible,
  taken,
  suggestedRole,
  onAdd,
  onClose,
}: {
  visible: boolean;
  taken: Iterable<number>;
  suggestedRole: Role | null;
  onAdd: (player: BoardPlayer) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [role, setRole] = useState<Role | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const chosenRole = role ?? suggestedRole ?? 'MID';
  const player = makeCustomPlayer({ name, role: chosenRole, number, photo }, taken);

  const reset = () => {
    setName('');
    setNumber('');
    setRole(null);
    setPhoto(null);
  };
  const close = () => {
    reset();
    onClose();
  };

  const choosePhoto = async () => {
    setBusy(true);
    const picked = await pickPlayerPhoto();
    setBusy(false);
    if (picked) setPhoto(picked);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <ThemedView style={styles.root}>
        <SafeAreaView style={styles.safe}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.form}>
            <View style={styles.bar}>
              <ThemedText type="smallBold" style={{ flex: 1 }}>
                Add your own player
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={close} style={styles.cancel}>
                <ThemedText themeColor="textSecondary">Cancel</ThemedText>
              </Pressable>
            </View>

            <Pressable accessibilityRole="button" accessibilityLabel="Choose a photo from your phone" onPress={() => void choosePhoto()} style={styles.photoButton}>
              <View style={[styles.photo, { backgroundColor: theme.backgroundElement }]}>
                {photo ? (
                  <Image source={{ uri: photo }} style={styles.photoImage} contentFit="cover" />
                ) : (
                  <ThemedText themeColor="textSecondary" style={{ fontSize: 34 }}>
                    📷
                  </ThemedText>
                )}
              </View>
              <ThemedText style={{ color: ACCENT, fontWeight: '600' }}>{busy ? 'Opening…' : photo ? 'Change photo' : 'Choose a photo'}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                You crop it to a square on the next screen.
              </ThemedText>
            </Pressable>

            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={MAX_CUSTOM_NAME}
              placeholder="Player name"
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel="Player name"
              style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
            />
            <TextInput
              value={number}
              onChangeText={(text) => setNumber(text.replace(/\D/g, '').slice(0, 2))}
              keyboardType="number-pad"
              placeholder="Shirt number (optional)"
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel="Shirt number"
              style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
            />

            <View style={styles.roles}>
              {ROLES.map((r) => (
                <Pressable
                  key={r}
                  accessibilityRole="button"
                  accessibilityState={{ selected: r === chosenRole }}
                  onPress={() => setRole(r)}
                  style={[styles.chip, { backgroundColor: r === chosenRole ? ACCENT : theme.backgroundElement }]}>
                  <ThemedText type="smallBold" style={{ color: r === chosenRole ? '#fff' : theme.text }}>
                    {ROLE_LABEL[r]}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={!player}
              onPress={() => {
                if (!player) return;
                onAdd(player);
                reset();
              }}
              style={[styles.add, !player && { opacity: 0.4 }]}>
              <ThemedText style={styles.addText}>Add to the pitch</ThemedText>
            </Pressable>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, padding: Spacing.three },
  form: { flex: 1, gap: Spacing.three },
  bar: { flexDirection: 'row', alignItems: 'center' },
  cancel: { minHeight: 44, paddingHorizontal: Spacing.three, justifyContent: 'center' },
  photoButton: { alignItems: 'center', gap: Spacing.one },
  photo: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photoImage: { width: '100%', height: '100%' },
  input: { minHeight: 48, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { minHeight: 40, borderRadius: 20, paddingHorizontal: Spacing.three, alignItems: 'center', justifyContent: 'center' },
  add: { minHeight: 52, borderRadius: 12, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  addText: { color: '#fff', fontWeight: '700' },
});
