import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { getCodeExercise, maxCodeLength } from "../../learning/code-exercises";
import { LessonHeader, LessonResult, LessonSuccess } from "../../learning/lesson-result";
import { lessons } from "../../learning/lessons";
import type { Lesson } from "../../learning/lessons";
import { useProgress } from "../../learning/progress";
import { colors, radii, spacing } from "../../theme/tokens";
import { Action, ActionLink, Screen, styles } from "../../ui/screen";

function Exercise({ lesson }: { lesson: Lesson }) {
  const progress = useProgress();
  const [answer, setAnswer] = useState<number>();
  const [source, setSource] = useState("");
  const [writingCode, setWritingCode] = useState(false);
  const exercise = getCodeExercise(lesson.id);
  const activeExercise = writingCode ? exercise : undefined;
  const hasInput = activeExercise ? !!source.trim() : answer !== undefined;
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | "error">();
  const [hint, setHint] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [pending, setPending] = useState(false);

  async function check() {
    if (!hasInput || pending) return;
    setPending(true);
    try {
      const correct = activeExercise
        ? await progress.submitCode(lesson, source)
        : await progress.submit(lesson, answer ?? -1);
      setFeedback(correct ? "correct" : "incorrect");
    } catch {
      setFeedback("error");
    } finally {
      setPending(false);
    }
  }

  function reset() {
    setAnswer(undefined);
    setSource("");
    setFeedback(undefined);
    setShowResult(false);
  }

  if (feedback === "correct") {
    return showResult
      ? <LessonResult lesson={lesson} onReview={reset}
        solution={activeExercise ? [activeExercise.starter, source.trim()].filter(Boolean).join("\n") : undefined}
        explanation={activeExercise?.explanation} />
      : <LessonSuccess lesson={lesson} onContinue={() => setShowResult(true)} />;
  }

  return (
    <Screen>
      <View style={local.content}>
        <LessonHeader lesson={lesson} />
        <View style={local.hero}>
          <View style={local.heroText}>
            <Text accessibilityRole="header" style={styles.subtitle}>{activeExercise?.title ?? lesson.title}</Text>
            <Text style={styles.muted}>{activeExercise?.instruction ?? lesson.theory}</Text>
          </View>
          <Image source={require("../../../assets/exercise-mascot.svg")} contentFit="contain" style={local.mascot} />
        </View>
        {exercise && (
          <Pressable accessibilityRole="button" disabled={pending} onPress={() => {
            reset();
            setWritingCode(!writingCode);
          }} style={local.mode}>
            <Text style={local.heading}>{writingCode ? "Выбрать ответ" : "Написать код"}</Text>
          </Pressable>
        )}
        <View style={[styles.card, local.panel, local.instruction]}>
          <View style={local.light}>
            <Image source={require("../../../assets/exercise-light.png")} contentFit="contain" style={local.icon} />
          </View>
          <View style={local.heroText}>
            <Text style={local.heading}>Что нужно сделать</Text>
            <Text style={styles.muted}>{activeExercise?.instruction ?? lesson.question}</Text>
          </View>
        </View>
        <View style={[styles.card, local.panel]}>
          <View style={local.row}>
            <Text style={local.heading}>{writingCode ? "Твой код (JavaScript)" : "Пример кода (JavaScript)"}</Text>
            <Pressable accessibilityRole="button" disabled={pending || !hasInput} onPress={reset} style={local.reset}>
              <Image source={require("../../../assets/exercise-reset.png")} contentFit="contain" style={local.icon} />
              <Text style={local.resetLabel}>Сбросить</Text>
            </Pressable>
          </View>
          {activeExercise ? (
            <>
            {!!activeExercise.starter && <Text style={[styles.card, styles.body, local.code]}>{activeExercise.starter}</Text>}
            <TextInput accessibilityLabel="Твой код JavaScript" placeholder="Напиши свой код здесь…"
              placeholderTextColor={colors.textMuted} multiline autoCapitalize="none" autoCorrect={false}
              editable={!pending} value={source} maxLength={maxCodeLength}
              onChangeText={value => { setSource(value); setFeedback(undefined); }}
              style={[styles.card, styles.body, local.code, local.editor]} />
            </>
          ) : <Text style={[styles.card, styles.body, local.code]}>{lesson.code}</Text>}
        </View>
        {!writingCode && lesson.options.map((option, index) => (
          <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: answer === index }}
            disabled={pending} onPress={() => { setAnswer(index); setFeedback(undefined); }}
            style={[styles.card, answer === index && local.selected]}>
            <Text style={styles.body}>{option}</Text>
          </Pressable>
        ))}
        <Action label={pending ? "Сохраняем…" : "Проверить"} disabled={!progress.ready || pending || !hasInput} onPress={() => void check()} />
        {progress.error && <Text accessibilityRole="alert" style={styles.body}>{progress.error}</Text>}
        {progress.error && <Action label="Повторить загрузку прогресса" onPress={progress.reload} />}
        {feedback && <Text accessibilityRole="alert" style={styles.body}>
          {feedback === "incorrect" ? "Пока неверно. Воспользуйся подсказкой и попробуй ещё раз." : "Не удалось сохранить прогресс. Попробуй ещё раз."}
        </Text>}
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: hint }} onPress={() => setHint(!hint)}
          style={[styles.card, local.hint]}>
          <Image source={require("../../../assets/star.png")} contentFit="contain" style={local.star} />
          <View style={local.heroText}>
            <Text style={local.heading}>Подсказка</Text>
            {hint && <Text style={styles.muted}>{activeExercise?.hint ?? lesson.hint}</Text>}
          </View>
        </Pressable>
        <ActionLink href={{ pathname: "/assistant", params: {
          lesson: lesson.id,
          choice: !writingCode && feedback === "incorrect" ? String(answer) : undefined,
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
  mode: { minHeight: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.outline, borderRadius: radii.button },
  editor: { minHeight: 160, textAlignVertical: "top" },
  selected: { borderColor: colors.accent },
  hint: { flexDirection: "row", alignItems: "center", backgroundColor: colors.warmSurface },
  star: { width: 36, height: 37 },
});
