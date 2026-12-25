import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { answerQuiz, fetchQuiz, type QuizState } from '@/features/game/api';
import { formatDollars } from '@/features/game/litter';
import { RefereeFace } from '@/features/game/referee';
import { RequireAccount } from '@/features/game/require-account';
import { useGame } from '@/features/game/store';
import { useTheme } from '@/hooks/use-theme';

const KEY = ['game', 'quiz'] as const;
const GREEN = '#1f9d55';
const RED = '#d64545';

/** Five questions a day. The server keeps the answers and pays; this screen only shows them and sends the player's choices. */
export default function QuizScreen() {
  const { t } = useTranslation();
  return (
    <RequireAccount title={t('quiz.title')}>
      <Quiz />
    </RequireAccount>
  );
}

function Quiz() {
  const { t } = useTranslation();
  const theme = useTheme();
  const outfit = useGame((s) => s.outfit);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: fetchQuiz, staleTime: 0 });
  // The answer just given stays on screen (right one green) until the player taps Next.
  const [shown, setShown] = useState<{ index: number; choice: number; right: number } | null>(null);

  const answer = useMutation({
    mutationFn: ({ question, choice }: { question: number; choice: number }) => answerQuiz(question, choice),
    onSuccess: (state, { question, choice }) => {
      queryClient.setQueryData<QuizState>(KEY, state);
      setShown({ index: question, choice, right: state.answered[question]!.right });
      if (state.done) void useGame.getState().refresh();
    },
  });

  if (query.isPending) return <Loading />;
  const state = query.data;
  if (!state) {
    return (
      <View style={styles.center}>
        <ThemedText themeColor="textSecondary">{t('quiz.error')}</ThemedText>
        <Pressable accessibilityRole="button" onPress={() => void query.refetch()} style={[styles.button, { backgroundColor: ACCENT }]}>
          <ThemedText style={styles.buttonText}>{t('quiz.retry')}</ThemedText>
        </Pressable>
      </View>
    );
  }

  const index = shown ? shown.index : state.answered.length;
  const finished = state.done && !shown;

  if (finished) {
    const none = state.correct === 0;
    const mood = state.correct === state.total ? 'cheer' : none ? 'yellow' : 'whistle';
    const summary =
      state.correct === state.total
        ? t('quiz.perfect', { amount: formatDollars(state.rewardCents) })
        : none
          ? t('quiz.none')
          : t('quiz.some', { correct: state.correct, total: state.total, amount: formatDollars(state.rewardCents) });
    return (
      <View style={styles.center}>
        <RefereeFace mood={mood} size={96} outfit={outfit} />
        <ThemedText type="subtitle" style={{ textAlign: 'center' }}>
          {summary}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
          {t('quiz.tomorrow')}
        </ThemedText>
      </View>
    );
  }

  const question = state.questions[index]!;
  const lastQuestion = index === state.total - 1;
  const locked = !!shown || answer.isPending;
  const gotIt = shown ? shown.choice === shown.right : false;

  return (
    <View style={{ gap: Spacing.three }}>
      {state.answered.length === 0 && !shown ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('quiz.intro')}
        </ThemedText>
      ) : null}
      <View style={styles.head}>
        <RefereeFace mood={shown ? (gotIt ? 'cheer' : 'yellow') : 'point'} size={56} outfit={outfit} />
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('quiz.question', { n: index + 1, total: state.total })}
        </ThemedText>
      </View>
      <ThemedText type="subtitle">{question.text}</ThemedText>

      {question.options.map((option, i) => {
        const isRight = shown?.right === i;
        const isWrongPick = shown && shown.choice === i && !isRight;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            disabled={locked}
            onPress={() => answer.mutate({ question: index, choice: i })}
            style={[
              styles.option,
              { backgroundColor: isRight ? GREEN : isWrongPick ? RED : theme.backgroundElement, opacity: locked && !isRight && !isWrongPick ? 0.55 : 1 },
            ]}
          >
            <ThemedText style={{ fontWeight: '600', color: isRight || isWrongPick ? '#fff' : theme.text }}>{option}</ThemedText>
          </Pressable>
        );
      })}

      {answer.isError ? (
        <ThemedText type="small" style={{ color: RED }}>
          {t('quiz.error')}
        </ThemedText>
      ) : null}

      {shown ? (
        <>
          <ThemedText type="smallBold" style={{ color: gotIt ? GREEN : RED }}>
            {gotIt ? t('quiz.right') : t('quiz.wrong', { answer: question.options[shown.right] })}
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={() => setShown(null)} style={[styles.button, { backgroundColor: ACCENT }]}>
            <ThemedText style={styles.buttonText}>{lastQuestion ? t('quiz.seeResult') : t('quiz.next')}</ThemedText>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: Spacing.three, marginTop: Spacing.five },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  option: { borderRadius: 14, paddingVertical: Spacing.three, paddingHorizontal: Spacing.three },
  button: { borderRadius: 999, paddingVertical: Spacing.three, paddingHorizontal: Spacing.four, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
});
