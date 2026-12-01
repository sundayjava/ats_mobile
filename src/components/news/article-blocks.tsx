import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import type { Block, Run } from '@/features/news/types';
import { useTheme } from '@/hooks/use-theme';

/** An article with at least this many blocks gets one ad inside it, after the fourth. */
const AD_AFTER = 4;
const MIN_BLOCKS_FOR_AD = 9;

/** Words with their bold, italic and links, as one run of text. A link opens in the in-app browser. */
function Runs({ runs, color, size = 17 }: { runs: Run[]; color: string; size?: number }) {
  return (
    <Text style={{ color, fontSize: size, lineHeight: size * 1.6 }}>
      {runs.map((run, i) => (
        <Text
          key={i}
          style={[
            run.bold && { fontWeight: '700' },
            run.italic && { fontStyle: 'italic' },
            run.href ? { color: ACCENT, textDecorationLine: 'underline' } : null,
          ]}
          onPress={run.href ? () => void WebBrowser.openBrowserAsync(run.href!) : undefined}
          accessibilityRole={run.href ? 'link' : undefined}>
          {run.text}
        </Text>
      ))}
    </Text>
  );
}

/** The article's body, block by block. Nothing here interprets markup: the blocks are already plain data. */
export function ArticleBlocks({ blocks }: { blocks: readonly Block[] }) {
  const theme = useTheme();
  const withAd = blocks.length >= MIN_BLOCKS_FOR_AD;

  return (
    <View style={styles.body}>
      {blocks.map((block, i) => (
        <View key={i}>
          <BlockView block={block} color={theme.text} muted={theme.textSecondary} line={theme.backgroundSelected} />
          {withAd && i === AD_AFTER - 1 && <ListAd />}
        </View>
      ))}
    </View>
  );
}

function BlockView({ block, color, muted, line }: { block: Block; color: string; muted: string; line: string }) {
  switch (block.type) {
    case 'p':
      return <Runs runs={block.runs} color={color} />;
    case 'h':
      return (
        <ThemedText accessibilityRole="header" style={[styles.heading, block.level === 2 ? styles.h2 : styles.h3]}>
          {block.text}
        </ThemedText>
      );
    case 'ul':
    case 'ol':
      return (
        <View style={styles.list}>
          {block.items.map((runs, n) => (
            <View key={n} style={styles.item}>
              <Text style={{ color: muted, fontSize: 17, lineHeight: 27, width: 24 }}>{block.type === 'ol' ? `${n + 1}.` : '•'}</Text>
              <View style={{ flex: 1 }}>
                <Runs runs={runs} color={color} />
              </View>
            </View>
          ))}
        </View>
      );
    case 'quote':
      return (
        <View style={[styles.quote, { borderLeftColor: ACCENT }]}>
          <Runs runs={block.runs.map((r) => ({ ...r, italic: true }))} color={muted} />
        </View>
      );
    case 'img':
      return (
        <View style={{ gap: 6 }}>
          <Image source={{ uri: block.url }} style={styles.image} contentFit="cover" cachePolicy="disk" transition={150} accessibilityLabel={block.alt} />
          {block.caption ? (
            <ThemedText type="small" themeColor="textSecondary">
              {block.caption}
            </ThemedText>
          ) : null}
        </View>
      );
    case 'hr':
      return <View style={[styles.rule, { backgroundColor: line }]} />;
  }
}

const styles = StyleSheet.create({
  body: { gap: Spacing.three },
  heading: { fontWeight: '700', marginTop: Spacing.two },
  h2: { fontSize: 24, lineHeight: 30 },
  h3: { fontSize: 20, lineHeight: 26 },
  list: { gap: Spacing.two },
  item: { flexDirection: 'row' },
  quote: { borderLeftWidth: 3, paddingLeft: Spacing.three },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: 10, backgroundColor: 'rgba(128,128,128,0.15)' },
  rule: { height: StyleSheet.hairlineWidth },
});
