import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput } from 'react-native';

import { AdSections } from '@/components/ad-sections';
import { Flag } from '@/components/flag';
import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { Row, Section } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { type Country, searchCountries, useCountries } from '@/features/league/useCountries';
import { useTheme } from '@/hooks/use-theme';

// A couple of hundred countries: a first ad after ten, then one every thirty.
const LONG = { first: 10, gaps: [30], minAfter: 5 };

const open = (c: Country) => router.push({ pathname: '/country', params: { name: c.name } });

/** Every country we hold, with its flag: the popular ones first, then all of them a to z; a search narrows it. Opening one lists its competitions. */
export default function Countries() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data, isPending, isError, refetch } = useCountries();
  const [text, setText] = useState('');
  const found = useMemo(() => (data ? searchCountries(data.all, text) : []), [data, text]);
  const searching = text.trim().length > 0;

  const render = (c: Country, first: boolean) => <Row leading={<Flag uri={c.flag} />} label={c.name} divider={!first} onPress={() => open(c)} />;

  return (
    <StackScreen title={t('explore.countries')}>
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
      {isPending ? (
        <Loading />
      ) : isError || !data ? (
        <Retry onPress={() => void refetch()} />
      ) : searching ? (
        found.length === 0 ? (
          <ThemedText themeColor="textSecondary">{t('explore.noCountries')}</ThemedText>
        ) : (
          <AdSections items={found} keyOf={(c) => c.name} render={render} rule={LONG} />
        )
      ) : (
        <>
          {data.popular.length > 0 && (
            <Section title={t('explore.popular')}>{data.popular.map((c, i) => <Row key={c.name} leading={<Flag uri={c.flag} />} label={c.name} divider={i > 0} onPress={() => open(c)} />)}</Section>
          )}
          <AdSections title={t('explore.allCountries', { count: data.all.length })} items={data.all} keyOf={(c) => c.name} render={render} rule={LONG} />
        </>
      )}
      {data ? <ListAd /> : null}
    </StackScreen>
  );
}

const styles = StyleSheet.create({ input: { minHeight: 48, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 } });
