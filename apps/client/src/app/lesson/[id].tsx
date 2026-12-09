import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { LessonHeader, LessonResult, LessonSuccess } from "../../learning/lesson-result";
import { lessons } from "../../learning/lessons";
import type { Lesson } from "../../learning/lessons";
import { useProgress } from "../../learning/progress";
import { colors, radii, spacing } from "../../theme/tokens";
import { Action, ActionLink, Screen, styles } from "../../ui/screen";

function Exercise({ lesson }: { lesson: Lesson }) {
  const progress = useProgress();
  const [answer, setAnswer] = useState<number>();
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | "error">();
  const [hint, setHint] = useState(false);
  const [showResult, setShowResult] = useState(false);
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

  function reset() {
    setAnswer(undefined);
    setFeedback(undefined);
    setShowResult(false);
  }

  if (feedback === "correct") {
    return showResult
      ? <LessonResult lesson={lesson} onReview={reset} />
      : <LessonSuccess lesson={lesson} onContinue={() => setShowResult(true)} />;
  }

  return (
    <Screen>
      <View style={local.content}>
        <LessonHeader lesson={lesson} />
        <View style={local.hero}>
          <View style={local.heroText}>
            <Text accessibilityRole="header" style={styles.subtitle}>{lesson.title}</Text>
            <Text style={styles.muted}>{lesson.theory}</Text>
          </View>
          <Image source={require("../../../assets/exercise-mascot.svg")} contentFit="contain" style={local.mascot} />
        </View>
        <View style={[styles.card, local.panel, local.instruction]}>
          <View style={local.light}>
            <Image source={require("../../../assets/exercise-light.png")} contentFit="contain" style={local.icon} />
          </View>
          <View style={local.heroText}>
            <Text style={local.heading}>Что нужно сделать</Text>
            <Text style={styles.muted}>{lesson.question}</Text>
          </View>
        </View>
        <View style={[styles.card, local.panel]}>
          <View style={local.row}>
            <Text style={local.heading}>Пример кода (JavaScript)</Text>
            <Pressable accessibilityRole="button" disabled={pending || answer === undefined} onPress={reset} style={local.reset}>
              <Image source={require("../../../assets/exercise-reset.png")} contentFit="contain" style={local.icon} />
              <Text style={local.resetLabel}>Сбросить</Text>
            </Pressable>
          </View>
          <Text style={[styles.card, styles.body, local.code]}>{lesson.code}</Text>
        </View>
        {lesson.options.map((option, index) => (
          <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: answer === index }}
            disabled={pending} onPress={() => { setAnswer(index); setFeedback(undefined); }}
            style={[styles.card, answer === index && local.selected]}>
            <Text style={styles.body}>{option}</Text>
          </Pressable>
        ))}
        <Action label={pending ? "Сохраняем…" : "Проверить"} disabled={!progress.ready || pending || answer === undefined} onPress={() => void check()} />
        {progress.error && <Text accessibilityRole="alert" style={styles.body}>{progress.error}</Text>}
        {feedback && <Text accessibilityRole="alert" style={styles.body}>
          {feedback === "incorrect" ? "Пока неверно. Воспользуйся подсказкой и попробуй ещё раз." : "Не удалось сохранить прогресс. Попробуй ещё раз."}
        </Text>}
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: hint }} onPress={() => setHint(!hint)}
          style={[styles.card, local.hint]}>
          <Image source={require("../../../assets/star.png")} contentFit="contain" style={local.star} />
          <View style={local.heroText}>
            <Text style={local.heading}>Подсказка</Text>
            {hint && <Text style={styles.muted}>{lesson.hint}</Text>}
          </View>
        </Pressable>
        <ActionLink href={{ pathname: "/assistant", params: {
          lesson: lesson.id,
          choice: feedback === "incorrect" ? String(answer) : undefined,
        } }} label="Спросить ИИ" />
      </View>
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
  content: { width: "100%", maxWidth: 450, alignSelf: "center", gap: 12 },
  hero: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroText: { flex: 1, gap: 6 },
  mascot: { width: "43%", maxWidth: 167, aspectRatio: 167 / 134 },
  panel: { backgroundColor: colors.surface, borderRadius: radii.button },
  instruction: { flexDirection: "row", alignItems: "flex-start", gap: spacing.headerGap },
  light: { width: 23, height: 23, borderRadius: 5, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
  icon: { width: 15, height: 15 },
  heading: { color: colors.text, fontSize: 12, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  reset: { minHeight: 34, flexDirection: "row", alignItems: "center", gap: 5 },
  resetLabel: { color: colors.accent, fontSize: 11 },
  code: { color: colors.text, fontFamily: "monospace", borderRadius: 6, padding: 10 },
  selected: { borderColor: colors.accent },
  hint: { flexDirection: "row", alignItems: "center", backgroundColor: colors.warmSurface },
  star: { width: 36, height: 37 },
});
