import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Flag } from '@/components/flag';
import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { Crest } from '@/components/matches/crest';
import { LeagueLogo } from '@/components/matches/league-logo';
import { Row, Section } from '@/components/settings';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { MIN_QUERY, readRecent, saveRecent, useSearch, withRecent } from '@/features/search/useSearch';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';

/** Search for clubs, competitions, countries and news, as on the website; the last five searches are kept. */
export default function Search() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [text, setText] = useState('');
  const query = useDebounced(text.trim(), 300);
  const [recent, setRecent] = useState<string[]>([]);
  const { data, isError, refetch } = useSearch(query);

  useEffect(() => {
    void readRecent().then(setRecent);
  }, []);

  const searching = text.trim().length >= MIN_QUERY;
  const remember = () => {
    const next = withRecent(recent, text);
    setRecent(next);
    void saveRecent(next);
  };
  // What is opened counts as the search having worked, so it is what is remembered.
  const go = (open: () => void) => () => {
    remember();
    open();
  };

  const empty = data && data.teams.length + data.leagues.length + data.countries.length + data.news.length === 0;

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('match.back')} onPress={() => router.back()} hitSlop={8} style={styles.back}>
            <Icon name="left" size={26} color={theme.text} />
          </Pressable>
          <View style={[styles.field, { backgroundColor: theme.backgroundElement }]}>
            <Icon name="search" size={20} color={theme.textSecondary} />
            <TextInput
              autoFocus
              value={text}
              onChangeText={setText}
              placeholder={t('search.placeholder')}
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel={t('search.placeholder')}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              onSubmitEditing={remember}
              maxLength={64}
              style={[styles.input, { color: theme.text }]}
            />
            {text ? (
              <Pressable accessibilityRole="button" accessibilityLabel={t('search.clear')} onPress={() => setText('')} hitSlop={8}>
                <Icon name="close" size={18} color={theme.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {!searching ? (
            recent.length > 0 ? (
              <Section title={t('search.recent')}>
                {recent.map((r, i) => (
                  <Row key={r} icon="search" label={r} divider={i > 0} onPress={() => setText(r)} />
                ))}
              </Section>
            ) : (
              <ThemedText themeColor="textSecondary">{t('search.hint')}</ThemedText>
            )
          ) : isError ? (
            <Retry onPress={() => void refetch()} />
          ) : !data ? (
            <Loading />
          ) : empty ? (
            <ThemedText themeColor="textSecondary">{t('search.none', { query: text.trim() })}</ThemedText>
          ) : (
            <>
              {data.teams.length > 0 && (
                <Section title={t('search.teams')}>
                  {data.teams.map((team, i) => (
                    <Row
                      key={team.id}
                      leading={<Crest id={team.id} size={30} />}
                      label={team.name}
                      note={`${team.league.name} · ${team.league.country}`}
                      divider={i > 0}
                      onPress={go(() => router.push({ pathname: '/team/[id]', params: { id: String(team.id), league: String(team.league.id) } }))}
                    />
                  ))}
                </Section>
              )}
              {data.leagues.length > 0 && (
                <Section title={t('search.competitions')}>
                  {data.leagues.map((l, i) => (
                    <Row
                      key={l.id}
                      leading={<LeagueLogo id={l.id} size={30} />}
                      label={l.name}
                      note={`${l.type === 'cup' ? t('search.cup') : t('search.league')} · ${l.country}`}
                      divider={i > 0}
                      onPress={go(() => router.push({ pathname: '/league/[id]', params: { id: String(l.id) } }))}
                    />
                  ))}
                </Section>
              )}
              {/* One ad between the sports results and the rest, once there are results to read. */}
              {data.teams.length + data.leagues.length > 0 && <ListAd />}
              {data.countries.length > 0 && (
                <Section title={t('search.countries')}>
                  {data.countries.map((c, i) => (
                    <Row key={c.name} leading={<Flag uri={c.flag} />} label={c.name} note={t('search.countryNote')} divider={i > 0} onPress={go(() => router.push({ pathname: '/country', params: { name: c.name } }))} />
                  ))}
                </Section>
              )}
              {data.news.length > 0 && (
                <Section title={t('search.news')}>
                  {data.news.map((a, i) => (
                    <Row
                      key={a.id}
                      icon="news"
                      label={a.title}
                      note={a.category.name}
                      divider={i > 0}
                      onPress={go(() => router.push({ pathname: '/news/[category]/[slug]', params: { category: a.category.slug, slug: a.slug } }))}
                    />
                  ))}
                </Section>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, paddingHorizontal: Spacing.two, minHeight: 56 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  field: { flex: 1, minHeight: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three },
  input: { flex: 1, fontSize: 16, minHeight: 44 },
  content: { padding: Spacing.three, gap: Spacing.four },
});
