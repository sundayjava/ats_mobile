import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dayKey, parseDay } from '@/features/matches/days';

/**
 * A row of days to move between. Today is marked and starts selected; the chosen day scrolls into view.
 * The chosen day is drawn like the active tab in the bottom bar: the opposite of the theme, with the theme's
 * background colour for its text.
 */
export function DayStrip({
  days,
  selected,
  onSelect,
  todayLabel,
}: {
  days: readonly string[];
  selected: string;
  onSelect: (day: string) => void;
  todayLabel: string;
}) {
  const theme = useTheme();
  const scroll = useRef<ScrollViewInstance>(null);
  const today = dayKey(new Date());

  useEffect(() => {
    const at = days.indexOf(selected);
    if (at > 1) scroll.current?.scrollTo({ x: (at - 1) * 64, animated: true });
  }, [days, selected]);

  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {days.map((day) => {
        const date = parseDay(day);
        const active = day === selected;
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(day)}
            style={[styles.day, { backgroundColor: active ? theme.text : theme.backgroundElement }]}>
            <ThemedText type="small" style={{ color: active ? theme.background : theme.textSecondary }}>
              {day === today ? todayLabel : date.toLocaleDateString([], { weekday: 'short' })}
            </ThemedText>
            <ThemedText type="smallBold" style={{ color: active ? theme.background : theme.text }}>
              {date.toLocaleDateString([], { day: 'numeric', month: 'short' })}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { gap: Spacing.two },
  day: {
    width: 56,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
