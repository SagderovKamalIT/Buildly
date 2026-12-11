import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { getCodeExercise, maxCodeLength } from "../../learning/code-exercises";
import { LessonMascot } from "../../learning/lesson-mascot";
import { LessonHeader, LessonResult, LessonSuccess } from "../../learning/lesson-result";
import { useLessonSound } from "../../learning/lesson-sound";
import { getLessonModule, getLessonPrerequisites, isLessonUnlocked, lessons } from "../../learning/lessons";
import type { Lesson } from "../../learning/lessons";
import { useProgress } from "../../learning/progress";
import { colors, radii, sizes, spacing } from "../../theme/tokens";
import { Action, ActionLink, Screen, styles } from "../../ui/screen";

type Stage = "example" | "practice" | "success" | "result";

function CodeExample({ text }: { text: string }) {
  return (
    <View style={[styles.card, local.panel]}>
      <Text style={styles.muted}>JavaScript</Text>
      <ScrollView horizontal keyboardShouldPersistTaps="handled">
        <Text selectable style={[styles.body, local.code]}>{text}</Text>
      </ScrollView>
    </View>
  );
}

function Exercise({ lesson }: { lesson: Lesson }) {
  const progress = useProgress();
  const sound = useLessonSound();
  const [stage, setStage] = useState<Stage>("example");
  const [answer, setAnswer] = useState<number>();
  const [source, setSource] = useState("");
  const [writingCode, setWritingCode] = useState(false);
  const exercise = getCodeExercise(lesson.id);
  const activeExercise = writingCode ? exercise : undefined;
  const hasInput = activeExercise ? !!source.trim() : answer !== undefined;
  const [feedback, setFeedback] = useState<"incorrect" | "error">();
  const [hint, setHint] = useState(false);
  const [pending, setPending] = useState(false);

  async function check() {
    if (!progress.ready || !hasInput || pending) return;
    setPending(true);
    const audioReady = sound.prepare();
    try {
      const correct = activeExercise
        ? await progress.submitCode(lesson, source)
        : await progress.submit(lesson, answer ?? -1);
      if (correct) {
        const finishesModule = lesson === getLessonModule(lesson.id)?.steps.at(-1) && !progress.completed.includes(lesson.id);
        void audioReady.then(() => sound.play(finishesModule ? "module" : "correct"));
        setStage("success");
      } else {
        void audioReady.then(() => sound.play("retry"));
        setFeedback("incorrect");
      }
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
    setHint(false);
  }

  if (stage === "success") return <LessonSuccess lesson={lesson} onContinue={() => setStage("result")} />;
  if (stage === "result") {
    return <LessonResult lesson={lesson} onReview={() => { reset(); setStage("example"); }}
      solution={activeExercise ? [activeExercise.starter, source.trim()].filter(Boolean).join("\n") : undefined}
      explanation={activeExercise?.explanation} />;
  }

  if (stage === "example") {
    return (
      <Screen key="example">
        <View style={local.content}>
          <LessonHeader lesson={lesson} step={1} sound={sound.available ? sound : undefined} />
          <View style={[styles.card, local.intro]}>
            <LessonMascot mood="ready" style={local.introMascot} />
            <Text accessibilityRole="header" style={[styles.title, local.center]}>{lesson.title}</Text>
            <Text style={[styles.body, local.center]}>{lesson.theory}</Text>
          </View>
          <CodeExample text={lesson.exampleCode ?? lesson.code} />
          {lesson.walkthrough && (
            <View style={[styles.card, local.panel]}>
              <Text style={styles.subtitle}>Как это работает</Text>
              {lesson.walkthrough.map((note, index) => (
                <View key={note} style={local.note}>
                  <Text style={local.noteIndex}>{index + 1}</Text>
                  <Text style={[styles.body, local.optionText]}>{note}</Text>
                </View>
              ))}
            </View>
          )}
          <Action label="К заданию" onPress={() => setStage("practice")} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen key="practice" footer={(
      <View style={local.footer}>
        {feedback === "incorrect" && <Text accessibilityRole="alert" style={styles.body}>Пока неверно. Попробуй ещё раз.</Text>}
        {feedback === "error" && <Text accessibilityRole="alert" style={styles.body}>Не удалось сохранить ответ. Попробуй ещё раз.</Text>}
        <Action label={pending ? "Сохраняем…" : "Проверить"} disabled={!progress.ready || pending || !hasInput} onPress={() => void check()} />
      </View>
    )}>
      <View style={local.content}>
        <LessonHeader lesson={lesson} step={2} sound={sound.available ? sound : undefined} />
        {exercise && (
          <View style={local.modes} accessibilityLabel="Режим задания">
            {["Выбрать ответ", "Написать код"].map((label, index) => {
              const selected = writingCode === (index === 1);
              return (
                <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }}
                  disabled={pending || selected}
                  onPress={() => { reset(); setWritingCode(index === 1); }}
                  style={[local.mode, selected && local.modeActive]}>
                  <Text style={selected ? styles.actionLabel : styles.body}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
        <Text accessibilityRole="header" style={styles.subtitle}>{activeExercise?.title ?? lesson.question}</Text>
        {activeExercise ? (
          <View style={[styles.card, local.panel]}>
            <Text style={styles.body}>{activeExercise.instruction}</Text>
            {!!activeExercise.starter && <Text selectable style={[styles.body, local.code]}>{activeExercise.starter}</Text>}
            <TextInput accessibilityLabel="Твой код JavaScript" placeholder="Напиши свой код здесь…"
              placeholderTextColor={colors.textMuted} multiline autoCapitalize="none" autoCorrect={false}
              editable={!pending} value={source} maxLength={maxCodeLength}
              onChangeText={value => { setSource(value); setFeedback(undefined); }}
              style={[styles.card, styles.body, local.code, local.editor]} />
            {!!source && <Pressable accessibilityRole="button" disabled={pending} onPress={reset} style={local.inlineAction}>
              <Text style={local.link}>Сбросить код</Text>
            </Pressable>}
          </View>
        ) : (
          <>
            <CodeExample text={lesson.code} />
            <View accessibilityRole="radiogroup" style={local.options}>
              {lesson.options.map((option, index) => (
                <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: answer === index }}
                  disabled={pending} onPress={() => { setAnswer(index); setFeedback(undefined); }}
                  style={[styles.card, local.option, answer === index && local.selected,
                    answer === index && feedback === "incorrect" && local.needsRetry]}>
                  <View style={[local.optionDot, answer === index && local.optionDotSelected]} />
                  <Text style={[styles.body, local.optionText]}>{option}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <View style={[styles.card, local.coach]}>
          <LessonMascot mood={feedback === "incorrect" ? "retry" : hint ? "hint" : "ready"}
            style={local.coachMascot} onHint={() => setHint(true)} />
          <View style={local.coachText} accessibilityLiveRegion="polite">
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: hint }} onPress={() => setHint(!hint)}
              style={local.inlineAction}>
              <Text style={local.link}>{hint ? "Скрыть подсказку" : "Подсказка"}</Text>
            </Pressable>
            {hint && <Text style={styles.body}>{activeExercise?.hint ?? lesson.hint}</Text>}
          </View>
        </View>

        {progress.error && <Text accessibilityRole="alert" style={styles.body}>{progress.error}</Text>}
        {progress.error && <Action label="Повторить загрузку прогресса" onPress={progress.reload} />}
        <View style={local.secondary}>
          <Pressable accessibilityRole="button" onPress={() => setStage("example")} disabled={pending} style={local.inlineAction}>
            <Text style={local.link}>К примеру</Text>
          </Pressable>
          <Link href={{ pathname: "/assistant", params: {
            lesson: lesson.id,
            choice: !writingCode && feedback === "incorrect" ? String(answer) : undefined,
          } }} asChild>
            <Pressable accessibilityRole="link" style={local.inlineAction}>
              <Text style={local.link}>Спросить ИИ</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </Screen>
  );
}

export function generateStaticParams() {
  return lessons.map(({ id }) => ({ id }));
}

export default function LessonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { completed, ready, error, reload } = useProgress();
  const lesson = lessons.find(item => item.id === id);
  if (!lesson) return <Screen><Text style={styles.title}>Урок не найден</Text><ActionLink href="/lessons" label="К урокам" /></Screen>;
  if (!isLessonUnlocked(lesson.id, completed)) {
    const prerequisite = getLessonPrerequisites(lesson.id).find(item => !completed.includes(item));
    const previous = lessons.find(item => item.id === prerequisite);
    return (
      <Screen>
        <Text accessibilityRole="header" style={styles.title}>{lesson.title}</Text>
        <Text style={styles.body}>{error ?? (!ready ? "Загружаем прогресс…" : `Сначала пройди урок «${previous?.title}».`)}</Text>
        {!!error && <Action label="Повторить загрузку" onPress={reload} />}
        {ready && previous && <ActionLink href={{ pathname: "/lesson/[id]", params: { id: previous.id } }} label="К доступному уроку" />}
        <Link href="/lessons" style={local.link}>К карте уроков</Link>
      </Screen>
    );
  }
  return <Exercise key={lesson.id} lesson={lesson} />;
}

const local = StyleSheet.create({
  content: { width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center", gap: spacing.headerGap * 0.75 },
  intro: { alignItems: "center", backgroundColor: colors.warmSurface, paddingBottom: spacing.headerGap * 1.5 },
  introMascot: { width: "65%", maxWidth: 167, aspectRatio: 167 / 134 },
  center: { textAlign: "center" },
  panel: { backgroundColor: colors.surface },
  note: { flexDirection: "row", alignItems: "flex-start", gap: spacing.headerGap / 2 },
  noteIndex: {
    width: 23, lineHeight: 23, borderRadius: radii.featureIcon, color: colors.text,
    backgroundColor: colors.warmSurface, fontWeight: "700", textAlign: "center",
  },
  code: { color: colors.text, fontFamily: "monospace", borderRadius: radii.featureIcon, padding: 8 },
  modes: { flexDirection: "row", gap: spacing.headerGap / 2 },
  mode: {
    flex: 1, minHeight: sizes.buttonHeight, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: colors.outline, borderRadius: radii.button, padding: 4,
  },
  modeActive: { backgroundColor: colors.warmSurface, borderColor: colors.primary },
  editor: { minHeight: 128, textAlignVertical: "top" },
  options: { gap: spacing.headerGap / 2 },
  option: { flexDirection: "row", alignItems: "center", minHeight: sizes.buttonHeight, backgroundColor: colors.surface },
  optionText: { flexShrink: 1 },
  optionDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.outline },
  optionDotSelected: { borderWidth: 5, borderColor: colors.accent },
  selected: { borderColor: colors.accent },
  needsRetry: { borderColor: colors.brand, backgroundColor: colors.warmSurface },
  coach: { flexDirection: "row", alignItems: "center", backgroundColor: colors.warmSurface, padding: 8 },
  coachMascot: { width: 58, height: sizes.buttonHeight },
  coachText: { flex: 1 },
  inlineAction: { justifyContent: "center", alignSelf: "flex-start", minHeight: sizes.buttonHeight },
  link: { ...styles.body, textDecorationLine: "underline" },
  secondary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.headerGap / 2 },
  footer: {
    width: "100%", maxWidth: sizes.mobileFrameWidth + spacing.screenInset * 2, alignSelf: "center",
    paddingHorizontal: spacing.screenInset, paddingVertical: spacing.headerGap / 2, gap: spacing.headerGap / 2,
    backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.border,
  },
});
