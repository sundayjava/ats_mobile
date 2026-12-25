import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { MIN_QUERY, useSearch } from '@/features/search/useSearch';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';

import { useGame } from './store';

/** Choosing the team you support: the referee fines you for what it does. */
export function TeamPicker({ visible, onClose, onChosen }: { visible: boolean; onClose: () => void; onChosen: (message: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const chooseTeam = useGame((s) => s.chooseTeam);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const query = useDebounced(text.trim(), 300);
  const search = useSearch(query);
  const teams = query.length >= MIN_QUERY ? (search.data?.teams ?? []) : [];

  const pick = async (id: number, name: string) => {
    const problem = await chooseTeam(id, name);
    if (problem) return setError(problem);
    setError(null);
    onChosen(t('game.teamChosen', { name }));
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={styles.bar}>
            <ThemedText type="subtitle" style={{ flex: 1, fontSize: 24, lineHeight: 30 }}>
              {t('game.chooseTeam')}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('game.close')}
              onPress={onClose}
              hitSlop={10}
              style={[styles.close, { backgroundColor: theme.backgroundElement }]}
            >
              <Icon name="close" size={20} color={theme.text} />
            </Pressable>
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={styles.rules}>
            {t('game.teamRules')}
          </ThemedText>
          <View style={[styles.field, { backgroundColor: theme.backgroundElement }]}>
            <Icon name="search" size={20} color={theme.textSecondary} />
            <TextInput
              autoFocus
              value={text}
              onChangeText={setText}
              placeholder={t('game.teamSearch')}
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel={t('game.teamSearch')}
              autoCorrect={false}
              autoCapitalize="none"
              style={[styles.input, { color: theme.text }]}
            />
          </View>
          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
          <FlatList
            data={teams}
            keyExtractor={(team) => String(team.id)}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', marginTop: Spacing.four }}>
                {query.length >= MIN_QUERY && !search.isFetching ? t('game.teamNone') : ''}
              </ThemedText>
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => void pick(item.id, item.name)}
                style={[styles.row, { borderBottomColor: theme.backgroundSelected }]}
              >
                <Crest id={item.id} size={32} />
                <View style={{ flex: 1 }}>
                  <ThemedText style={{ fontWeight: '700' }}>{item.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {item.league.country}
                  </ThemedText>
                </View>
              </Pressable>
            )}
          />
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.two },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rules: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: 14,
    height: 48,
  },
  input: { flex: 1, fontSize: 16 },
  error: { color: '#dc2626', paddingHorizontal: Spacing.three, paddingTop: Spacing.two, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
