import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { type InfoPage, type PageBlock, type PageRun, targetForLink } from '@/features/pages/pages';
import { useTheme } from '@/hooks/use-theme';
import { openSitePage } from '@/lib/open-page';

function follow(href: string) {
  const target = targetForLink(href);
  if (!target) return;
  if (target.kind === 'page') router.push(`/info/${target.slug}` as never);
  else if (target.kind === 'site') void openSitePage(target.path);
  else if (target.kind === 'mail') void Linking.openURL(target.url).catch(() => undefined);
  else void WebBrowser.openBrowserAsync(target.url).catch(() => undefined);
}

function Runs({ runs, color }: { runs: PageRun[]; color: string }) {
  return (
    <Text style={{ color, fontSize: 16, lineHeight: 25 }}>
      {runs.map((run, i) => (
        <Text
          key={i}
          style={[run.bold && { fontWeight: '700' }, run.italic && { fontStyle: 'italic' }, run.href ? { color: ACCENT, textDecorationLine: 'underline' } : null]}
          onPress={run.href ? () => follow(run.href!) : undefined}
          accessibilityRole={run.href ? 'link' : undefined}>
          {run.text}
        </Text>
      ))}
    </Text>
  );
}

function Block({ block, color }: { block: PageBlock; color: string }) {
  if (block.type === 'h') {
    return (
      <ThemedText accessibilityRole="header" style={block.level === 2 ? styles.h2 : styles.h3}>
        {block.text}
      </ThemedText>
    );
  }
  if (block.type === 'li') {
    return (
      <View style={styles.li}>
        <Text style={{ color, fontSize: 16, lineHeight: 25 }}>•</Text>
        <View style={{ flex: 1 }}>
          <Runs runs={block.runs} color={color} />
        </View>
      </View>
    );
  }
  return <Runs runs={block.runs} color={color} />;
}

/** One of the information pages (about, privacy, terms…), as a screen of the app. */
export function InfoPageView({ page }: { page: InfoPage }) {
  const theme = useTheme();
  return (
    <StackScreen title={page.title}>
      {page.updated ? (
        <ThemedText type="small" themeColor="textSecondary">
          {page.updated}
        </ThemedText>
      ) : null}
      <View style={styles.body}>
        {page.blocks.map((block, i) => (
          <Block key={i} block={block} color={theme.text} />
        ))}
      </View>
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.two },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '700', marginTop: Spacing.three },
  h3: { fontSize: 17, lineHeight: 24, fontWeight: '700', marginTop: Spacing.two },
  li: { flexDirection: 'row', gap: Spacing.two, paddingLeft: Spacing.two },
});
