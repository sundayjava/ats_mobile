import { Fragment, type ReactNode } from 'react';

import { Section } from '@/components/settings';
import { ListAd } from '@/features/ads/ListAd';
import { type AdRule, insertAds, LONG_LIST_ADS, LONG_LIST_ROWS } from '@/features/ads/placement';

/**
 * Settings-style rows in cards, with ads between the cards: the list is cut where an ad falls, so an ad
 * never sits inside a card. A short list stays one card with no ad of its own (the screen has its foot ad).
 * `rule` spaces the ads for very long lists, so a couple of hundred countries do not carry twenty of them.
 */
export function AdSections<T>({ title, items, keyOf, render, rule = LONG_LIST_ADS }: { title?: string; items: readonly T[]; keyOf: (item: T) => string; render: (item: T, first: boolean) => ReactNode; rule?: AdRule }) {
  if (items.length === 0) return null;
  const rows = items.length > LONG_LIST_ROWS ? insertAds(items, () => true, rule) : [...items];

  const chunks: { key: string; items: T[] }[] = [{ key: 'c0', items: [] }];
  const ads: string[] = [];
  for (const row of rows) {
    if (typeof row === 'object' && row !== null && 'type' in row && (row as { type?: string }).type === 'ad' && 'key' in row && String((row as { key: string }).key).startsWith('ad-')) {
      ads.push((row as { key: string }).key);
      chunks.push({ key: `c${chunks.length}`, items: [] });
    } else {
      chunks[chunks.length - 1]!.items.push(row as T);
    }
  }

  return (
    <>
      {chunks.map((chunk, i) => (
        <Fragment key={chunk.key}>
          {i > 0 && <ListAd key={ads[i - 1]} />}
          <Section title={i === 0 ? title : undefined}>{chunk.items.map((item, j) => <Fragment key={keyOf(item)}>{render(item, j === 0)}</Fragment>)}</Section>
        </Fragment>
      ))}
    </>
  );
}
