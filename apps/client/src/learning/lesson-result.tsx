import { Image } from "expo-image";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { radii, spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, ActionLink, Screen, useScreenStyles } from "../ui/screen";
import { LessonMascot } from "./lesson-mascot";
import { courseLevels } from "./course-levels";
import { findNextLesson, getLessonTrack, getLessonModule, isLessonUnlocked } from "./lessons";
import type { Lesson } from "./lessons";
import { useProgress } from "./progress";

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const steps = ["Пример", "Тест", "Написание кода", "Разбор"] as const;

export function LessonHeader({ lesson, step, sound, stepLabel }: {
  lesson: Lesson; step: 1 | 2 | 3 | 4; stepLabel?: string; sound?: { enabled: boolean; toggle: () => void };
}) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { activity } = useProgress();
  const track = getLessonTrack(lesson.id);
  const module = getLessonModule(lesson.id);
  return (
    <View style={local.header}>
      <Link href={{ pathname: "/lessons", params: { course: track.courseId, level: track.level } }} asChild>
        <Pressable accessibilityRole="link" accessibilityLabel="К карте уроков" style={local.close}>
          <Text style={local.cross}>×</Text>
        </Pressable>
      </Link>
      <View style={local.lessonProgress}>
        <Text style={local.heading}>{module
          ? `${module.title} · ${module.steps.indexOf(lesson) + 1} из ${module.steps.length}`
          : lesson.title}</Text>
        <View accessibilityRole="progressbar" accessibilityLabel="Шаг урока"
          accessibilityValue={{ min: 0, max: steps.length, now: step }} aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step} style={local.track}>
          {steps.map((label, index) => <View key={label} style={[local.segment, index < step && local.fill]} />)}
        </View>
        <Text style={styles.muted}>{stepLabel ?? steps[step - 1]}</Text>
      </View>
      <View style={local.streak}>
        <Image source={require("../../assets/flame.png")} contentFit="contain" style={local.icon} />
        <Text style={local.heading}>{activity.streak}</Text>
      </View>
      {sound && (
        <Pressable onPress={sound.toggle} accessibilityRole="switch" accessibilityState={{ checked: sound.enabled }}
          accessibilityLabel="Звук урока" style={[local.sound, sound.enabled && local.soundOn]}>
          <Text style={local.soundIcon}>{sound.enabled ? "♫" : "♪"}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function LessonSuccess({ lesson, onContinue }: { lesson: Lesson; onContinue: () => void }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  return (
    <Screen>
      <View style={local.content}>
        <LessonHeader lesson={lesson} step={4} />
        <View style={local.celebration}>
          <LessonMascot mood="success" style={local.largeMascot} />
          <Text accessibilityRole="header" style={styles.title}>Отлично!</Text>
          <Text style={local.body}>Тест и задание с кодом пройдены</Text>
        </View>
        <Action label="К объяснению" onPress={onContinue} />
      </View>
    </Screen>
  );
}

export function LessonResult({ lesson, onReview, solution, explanation }: {
  lesson: Lesson;
  onReview: () => void;
  solution: string;
  explanation: string;
}) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { completed, activity } = useProgress();
  const track = getLessonTrack(lesson.id);
  const module = getLessonModule(lesson.id);
  const nextInModule = module?.steps.find(item => !completed.includes(item.id) && isLessonUnlocked(item.id, completed));
  const next = nextInModule ?? findNextLesson(completed, track.courseId, track.level);
  const moduleComplete = lesson === module?.steps.at(-1) && module.steps.every(item => completed.includes(item.id));

  return (
    <Screen>
      <View style={local.content}>
        <LessonHeader lesson={lesson} step={4} />
        <View style={local.resultArt}>
          <LessonMascot mood="review" style={local.smallMascot} />
          <Text accessibilityRole="header" style={local.body}>Урок пройден</Text>
        </View>
        <View style={[styles.card, local.solution]}>
          <Text style={local.heading}>Ответ в тесте</Text>
          <Text style={local.body}>{lesson.options[lesson.correct]}</Text>
          <Text style={local.body}>{lesson.explanation}</Text>
        </View>
        <View style={[styles.card, local.solution]}>
          <View style={local.row}>
            <Text style={local.heading}>Твой код</Text>
            <View style={local.streak}>
              <Image source={require("../../assets/result-check.png")} contentFit="contain" style={local.check} />
              <Text style={local.correct}>Верно</Text>
            </View>
          </View>
          <Text style={[styles.card, local.answer]}>{solution}</Text>
        </View>
        <View style={[styles.card, local.explanation]}>
          <Image source={require("../../assets/star.png")} contentFit="contain" style={local.star} />
          <View style={local.explanationText}>
            <Text style={local.heading}>Объяснение</Text>
            <Text style={local.body}>{explanation}</Text>
          </View>
        </View>
        <View style={[styles.card, local.seriesCard]}>
          <View style={local.row}>
            <View style={local.streak}>
              <Image source={require("../../assets/flame.png")} contentFit="contain" style={local.icon} />
              <Text style={styles.subtitle}>{activity.streak}</Text>
              <Text style={local.heading}>дней подряд</Text>
            </View>
            <Image source={require("../../assets/level-beginner.svg")} contentFit="contain" style={local.icon} />
          </View>
          <View style={local.row}>
            {activity.week.map((day, index) => (
              <View key={day.day} style={local.calendarDay}>
                <Text accessibilityLabel={day.complete ? "Урок пройден" : "Нет завершённых уроков"}
                  style={[local.calendarDot, day.complete && local.calendarComplete]}>{day.complete ? "✓" : "○"}</Text>
                <Text style={local.weekday}>{weekdays[index]}</Text>
              </View>
            ))}
          </View>
        </View>
        {moduleComplete && next && <Text accessibilityLiveRegion="polite" style={styles.subtitle}>Модуль «{module.title}» завершён!</Text>}
        {next ? <ActionLink href={{ pathname: "/lesson/[id]", params: { id: next.id } }} label="Следующий урок" />
          : <>
            <Text accessibilityLiveRegion="polite" style={styles.body}>Уровень «{courseLevels[track.level]}» завершён!</Text>
            <ActionLink href={{ pathname: "/profile", params: { course: track.courseId, level: track.level } }} label="Посмотреть прогресс" />
          </>}
        <Pressable accessibilityRole="button" onPress={onReview} style={local.review}>
          <Text style={local.heading}>Вернуться к уроку</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  content: { width: "100%", maxWidth: 336, alignSelf: "center", gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  cross: { color: colors.text, fontSize: 26 },
  lessonProgress: { flex: 1, gap: 6, alignItems: "center" },
  heading: { color: colors.text, fontSize: 12, fontWeight: "700" },
  body: { color: colors.text, fontSize: 12, lineHeight: 19 },
  track: { width: "100%", flexDirection: "row", gap: 4 },
  segment: { height: 5, flex: 1, backgroundColor: colors.track, borderRadius: 3 },
  fill: { backgroundColor: colors.accent },
  streak: { flexDirection: "row", alignItems: "center", gap: 5 },
  icon: { width: 22, height: 22 },
  sound: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radii.button },
  soundOn: { backgroundColor: colors.warmSurface },
  soundIcon: { color: colors.text, fontSize: 22 },
  celebration: { minHeight: 300, gap: spacing.headerGap, alignItems: "center", justifyContent: "center" },
  largeMascot: { width: 232, height: 194 },
  resultArt: { alignItems: "center", gap: 8 },
  smallMascot: { width: 163, height: 136 },
  solution: { backgroundColor: colors.surface },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  answer: { color: colors.text, fontFamily: "monospace", padding: 10 },
  correct: { color: colors.success, fontSize: 11 },
  check: { width: 15, height: 15 },
  explanation: { flexDirection: "row", alignItems: "center", backgroundColor: colors.successSurface },
  explanationText: { flex: 1, gap: 3 },
  star: { width: 36, height: 37 },
  seriesCard: { borderColor: colors.primary, gap: 8 },
  calendarDay: { alignItems: "center", gap: 4 },
  calendarDot: { color: colors.textMuted, width: 23, height: 23, borderWidth: 1, borderColor: colors.border, borderRadius: 12, textAlign: "center", lineHeight: 21 },
  calendarComplete: { color: colors.brand, backgroundColor: colors.surface },
  weekday: { color: colors.textMuted, fontSize: 9 },
  review: { alignItems: "center", justifyContent: "center", minHeight: 46, borderWidth: 1, borderColor: colors.outline, borderRadius: radii.button, marginBottom: spacing.headerGap },
}));
