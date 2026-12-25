import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { getCodeExercise, maxCodeLength } from "../../learning/code-exercises";
import type { CodeExercise } from "../../learning/code-exercises";
import { LessonMascot } from "../../learning/lesson-mascot";
import { LessonNarration } from "../../learning/lesson-narration";
import { getLessonNarration } from "../../learning/lesson-narrations";
import { LessonHeader, LessonResult, LessonSuccess } from "../../learning/lesson-result";
import { useLessonSound } from "../../learning/lesson-sound";
import { LessonWarmup } from "../../learning/lesson-warmup";
import { getLessonWarmup } from "../../learning/lesson-warmups";
import { allLessons, getLessonCourse, getLessonModule, getLessonPrerequisites, getLessonTrack, isLessonUnlocked } from "../../learning/lessons";
import type { Lesson } from "../../learning/lessons";
import { useProgress } from "../../learning/progress";
import { colors, radii, sizes, spacing } from "../../theme/tokens";
import { Action, ActionLink, Screen, styles } from "../../ui/screen";

type Stage = "quiz" | "code" | "success" | "result";

function CodeExample({ text, language }: { text: string; language: string }) {
  return (
    <View style={[styles.card, local.codePanel]}>
      <Text style={[styles.muted, local.languageLabel]}>{language}</Text>
      <ScrollView horizontal keyboardShouldPersistTaps="handled">
        <Text selectable style={[styles.body, local.code, local.codeText]}>{text}</Text>
      </ScrollView>
    </View>
  );
}

function Exercise({ lesson, exercise }: { lesson: Lesson; exercise: CodeExercise }) {
  const language = getLessonCourse(lesson.id).title;
  const progress = useProgress();
  const sound = useLessonSound();
  const [stage, setStage] = useState<Stage>("quiz");
  const [showExample, setShowExample] = useState(true);
  const [showWarmup, setShowWarmup] = useState(false);
  const [warmupSeen, setWarmupSeen] = useState(false);
  const warmup = getLessonWarmup(lesson.id);
  const narration = getLessonNarration(lesson.id);
  const [answer, setAnswer] = useState<number>();
  const [source, setSource] = useState("");
  const writingCode = stage === "code";
  const hasInput = writingCode ? !!source.trim() : answer !== undefined;
  const [feedback, setFeedback] = useState<"incorrect" | "error">();
  const [hint, setHint] = useState(false);
  const [pending, setPending] = useState(false);

  async function check() {
    if (!progress.ready || !hasInput || pending || answer === undefined) return;
    const audioReady = sound.prepare();
    if (!writingCode) {
      if (answer !== lesson.correct) {
        void audioReady.then(() => sound.play("retry"));
        setFeedback("incorrect");
        return;
      }
      setFeedback(undefined);
      setHint(false);
      setStage("code");
      return;
    }

    setPending(true);
    try {
      const correct = await progress.submitPractice(lesson, { answer, source });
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

  function resetCode() {
    setSource("");
    setFeedback(undefined);
    setHint(false);
  }

  if (stage === "success") return <LessonSuccess lesson={lesson} onContinue={() => setStage("result")} />;
  if (stage === "result") {
    return <LessonResult lesson={lesson}
      onReview={() => { setAnswer(undefined); resetCode(); setStage("quiz"); setShowExample(true); setWarmupSeen(false); }}
      solution={[exercise.starter, source.trim()].filter(Boolean).join("\n")}
      explanation={exercise.explanation} />;
  }

  if (warmup && showWarmup) {
    return (
      <Screen key="warmup">
        <View style={local.content}>
          <LessonHeader lesson={lesson} step={1} stepLabel="Разминка" sound={sound.available ? sound : undefined} />
          <LessonWarmup warmup={warmup} onContinue={() => { setShowWarmup(false); setWarmupSeen(true); }} />
        </View>
      </Screen>
    );
  }

  const offerWarmup = warmup && !warmupSeen && !writingCode;
  if (showExample) {
    return (
      <Screen key="example">
        <View style={local.content}>
          <LessonHeader lesson={lesson} step={1} sound={sound.available ? sound : undefined} />
          <View style={[styles.card, local.intro]}>
            <LessonMascot mood="ready" style={local.introMascot} />
            <Text accessibilityRole="header" style={[styles.title, local.center]}>{lesson.title}</Text>
            <Text style={[styles.body, local.center]}>{lesson.theory}</Text>
          </View>
          {narration && <LessonNarration narration={narration} />}
          <CodeExample text={lesson.exampleCode ?? lesson.code} language={language} />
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
          <Action label={writingCode ? "К написанию кода" : offerWarmup ? "К разминке" : "К тесту"}
            onPress={() => { setShowExample(false); if (offerWarmup) setShowWarmup(true); }} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen key={stage} footer={(
      <View style={local.footer}>
        {feedback === "incorrect" && <Text accessibilityRole="alert" style={styles.body}>Пока неверно. Попробуй ещё раз.</Text>}
        {feedback === "error" && <Text accessibilityRole="alert" style={styles.body}>Не удалось сохранить ответ. Попробуй ещё раз.</Text>}
        <Action label={pending ? "Сохраняем…" : "Проверить"} disabled={!progress.ready || pending || !hasInput} onPress={() => void check()} />
      </View>
    )}>
      <View style={local.content}>
        <LessonHeader lesson={lesson} step={writingCode ? 3 : 2} sound={sound.available ? sound : undefined} />
        {writingCode && <Text style={styles.muted}>✓ Тест пройден</Text>}
        <Text accessibilityRole="header" style={styles.subtitle}>{writingCode ? exercise.title : lesson.question}</Text>
        {writingCode ? (
          <View style={[styles.card, local.panel]}>
            <Text style={styles.body}>{exercise.instruction}</Text>
            {!!exercise.starter && <CodeExample text={exercise.starter} language={language} />}
            <TextInput accessibilityLabel={`Твой код ${language}`} placeholder="Напиши свой код здесь…"
              placeholderTextColor={colors.codeMuted} multiline autoCapitalize="none" autoCorrect={false}
              editable={!pending} value={source} maxLength={maxCodeLength}
              onChangeText={value => { setSource(value); setFeedback(undefined); }}
              style={[styles.card, styles.body, local.code, local.codeText, local.editor]} />
            {!!source && <Pressable accessibilityRole="button" disabled={pending} onPress={resetCode} style={local.inlineAction}>
              <Text style={local.link}>Сбросить код</Text>
            </Pressable>}
          </View>
        ) : (
          <>
            <CodeExample text={lesson.code} language={language} />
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
            {hint && <Text style={styles.body}>{writingCode ? exercise.hint : lesson.hint}</Text>}
          </View>
        </View>

        {progress.error && <Text accessibilityRole="alert" style={styles.body}>{progress.error}</Text>}
        {progress.error && <Action label="Повторить загрузку прогресса" onPress={progress.reload} />}
        <View style={local.secondary}>
          <Pressable accessibilityRole="button" onPress={() => { setFeedback(undefined); setShowExample(true); }}
            disabled={pending} style={local.inlineAction}>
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
  return allLessons.map(({ id }) => ({ id }));
}

export default function LessonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { completed, ready, error, reload } = useProgress();
  const lesson = allLessons.find(item => item.id === id);
  if (!lesson) return <Screen><Text style={styles.title}>Урок не найден</Text><ActionLink href="/lessons" label="К урокам" /></Screen>;
  if (!isLessonUnlocked(lesson.id, completed)) {
    const track = getLessonTrack(lesson.id);
    const prerequisite = getLessonPrerequisites(lesson.id).find(item => !completed.includes(item));
    const previous = allLessons.find(item => item.id === prerequisite);
    return (
      <Screen>
        <Text accessibilityRole="header" style={styles.title}>{lesson.title}</Text>
        <Text style={styles.body}>{error ?? (!ready ? "Загружаем прогресс…" : `Сначала пройди урок «${previous?.title}».`)}</Text>
        {!!error && <Action label="Повторить загрузку" onPress={reload} />}
        {ready && previous && <ActionLink href={{ pathname: "/lesson/[id]", params: { id: previous.id } }} label="К доступному уроку" />}
        <Link href={{ pathname: "/lessons", params: { course: track.courseId, level: track.level } }} style={local.link}>К карте уроков</Link>
      </Screen>
    );
  }
  const exercise = getCodeExercise(lesson.id);
  if (!exercise) return <Screen><Text style={styles.title}>Практика пока недоступна</Text><ActionLink href="/lessons" label="К урокам" /></Screen>;
  return <Exercise key={lesson.id} lesson={lesson} exercise={exercise} />;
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
  codePanel: { backgroundColor: colors.codeSurface, borderColor: colors.codeEdge },
  languageLabel: { color: colors.codeMuted, fontWeight: "700" },
  codeText: { color: colors.codeText },
  editor: { minHeight: 128, textAlignVertical: "top", backgroundColor: colors.codeSurface, borderColor: colors.codeEdge },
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
