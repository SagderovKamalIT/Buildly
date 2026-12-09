import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { findNextLesson, lessons } from "../../learning/lessons";
import type { Lesson } from "../../learning/lessons";
import { useProgress } from "../../learning/progress";
import { colors } from "../../theme/tokens";
import { Action, ActionLink, Screen, styles } from "../../ui/screen";

function Exercise({ lesson }: { lesson: Lesson }) {
  const progress = useProgress();
  const next = findNextLesson(progress.completed);
  const [answer, setAnswer] = useState<number>();
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | "error">();
  const [hint, setHint] = useState(false);
  const [pending, setPending] = useState(false);

  async function check() {
    if (answer === undefined || pending) return;
    setPending(true);
    try {
      setFeedback(await progress.submit(lesson, answer) ? "correct" : "incorrect");
    } catch {
      setFeedback("error");
    } finally {
      setPending(false);
    }
  }

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>{lesson.title}</Text>
      <Text style={styles.body}>{lesson.theory}</Text>
      <Text style={[styles.card, styles.body, local.code]}>{lesson.code}</Text>
      <Text style={styles.subtitle}>{lesson.question}</Text>
      {lesson.options.map((option, index) => (
        <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: answer === index }}
          disabled={pending} onPress={() => { setAnswer(index); setFeedback(undefined); }}
          style={[styles.card, answer === index && local.selected]}>
          <Text style={styles.body}>{option}</Text>
        </Pressable>
      ))}
      <Action label="Подсказка" onPress={() => setHint(!hint)} />
      {hint && <Text style={styles.body}>{lesson.hint}</Text>}
      <Action label={pending ? "Сохраняем…" : "Проверить"} disabled={!progress.ready || pending || answer === undefined} onPress={() => void check()} />
      {progress.error && <Text accessibilityRole="alert" style={styles.body}>{progress.error}</Text>}
      {feedback && (
        <Text accessibilityRole="alert" style={styles.body}>
          {feedback === "correct" ? `Верно! ${lesson.explanation}`
            : feedback === "incorrect" ? "Пока неверно. Воспользуйся подсказкой и попробуй ещё раз."
              : "Не удалось сохранить прогресс. Попробуй ещё раз."}
        </Text>
      )}
      <ActionLink href={{ pathname: "/assistant", params: {
        lesson: lesson.id,
        choice: feedback === "incorrect" ? String(answer) : undefined,
      } }} label="Спросить ИИ" />
      {feedback === "correct" && (next ? (
        <ActionLink href={{ pathname: "/lesson/[id]", params: { id: next.id } }} label="Следующий урок" />
      ) : (
        <>
          <Text accessibilityLiveRegion="polite" style={styles.body}>Курс JavaScript завершён!</Text>
          <ActionLink href="/profile" label="Посмотреть прогресс" />
        </>
      ))}
    </Screen>
  );
}

export function generateStaticParams() {
  return lessons.map(({ id }) => ({ id }));
}

export default function LessonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = lessons.find(item => item.id === id);
  if (!lesson) return <Screen><Text style={styles.title}>Урок не найден</Text><ActionLink href="/lessons" label="К урокам" /></Screen>;
  return <Exercise key={lesson.id} lesson={lesson} />;
}

const local = StyleSheet.create({
  code: { color: colors.text, fontFamily: "monospace" },
  selected: { borderColor: colors.accent },
});
