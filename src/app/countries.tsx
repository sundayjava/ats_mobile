import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Flag } from '@/components/flag';
import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { countryItems } from '@/features/league/countryRows';
import { type Country, searchCountries, useCountries } from '@/features/league/useCountries';
import { useTheme } from '@/hooks/use-theme';

const open = (c: Country) => router.push({ pathname: '/country', params: { name: c.name } });

/** Every country we hold, with its flag: the popular ones first, then all of them a to z; a search narrows it. A virtualized list, so only the rows on screen are drawn. */
export default function Countries() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data, isPending, isError, refetch } = useCountries();
  const [text, setText] = useState('');
  const searching = text.trim().length > 0;

  const items = useMemo(() => {
    if (!data) return [];
    if (searching) return countryItems([{ title: null, countries: searchCountries(data.all, text) }]);
    return countryItems([
      ...(data.popular.length > 0 ? [{ title: t('explore.popular'), countries: data.popular }] : []),
      { title: t('explore.allCountries', { count: data.all.length }), countries: data.all },
    ]);
  }, [data, text, searching, t]);

  return (
    <StackScreen title={t('explore.countries')} scrollable={false}>
      <View style={styles.search}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('explore.searchCountries')}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={t('explore.searchCountries')}
          autoCorrect={false}
          autoCapitalize="none"
          style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        />
      </View>
      {isPending ? (
        <Loading />
      ) : isError || !data ? (
        <Retry onPress={() => void refetch()} />
      ) : (
        <FlatList showsHorizontalScrollIndicator={false}
          data={items}
          keyExtractor={(item) => item.key}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={14}
          windowSize={7}
          maxToRenderPerBatch={10}
          removeClippedSubviews
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          ListEmptyComponent={<ThemedText themeColor="textSecondary">{t('explore.noCountries')}</ThemedText>}
          ListFooterComponent={items.length > 0 ? <ListAd /> : undefined}
          renderItem={({ item }) =>
            item.type === 'ad' ? (
              <ListAd />
            ) : item.type === 'head' ? (
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.head}>
                {item.title.toUpperCase()}
              </ThemedText>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.country.name}
                onPress={() => open(item.country)}
                style={[styles.row, { backgroundColor: theme.backgroundElement, borderBottomColor: theme.backgroundSelected }]}>
                <Flag uri={item.country.flag} />
                <ThemedText numberOfLines={1} style={{ flex: 1 }}>
                  {item.country.name}
                </ThemedText>
                <Icon name="right" size={18} color={theme.textSecondary} />
              </Pressable>
            )
          }
        />
      )}
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  input: { minHeight: 48, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 },
  content: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.five },
  head: { paddingTop: Spacing.three, paddingBottom: Spacing.one, paddingHorizontal: Spacing.two },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, borderBottomWidth: StyleSheet.hairlineWidth },
});
