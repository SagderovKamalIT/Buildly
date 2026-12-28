import { Image } from "expo-image";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { emailSignInAvailable } from "../auth/client";
import { useActiveCourse } from "../learning/active-course";
import { cancelCourseSelection, finishCourseSelection } from "../learning/course-entry";
import { courseIcons } from "../learning/course-icons";
import { courseLevels } from "../learning/course-levels";
import type { CourseLevel } from "../learning/course-levels";
import { goalIds, learningGoals, recommendCourses } from "../learning/course-recommendations";
import type { LearningGoal } from "../learning/course-recommendations";
import { availableCourses, getCourseLessonCount } from "../learning/lessons";
import type { CourseId } from "../learning/lessons";
import { radii, sizes, spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, Screen, makeScreenStyles, useScreenStyles } from "../ui/screen";

const levels = [
  { id: "beginner", image: require("../../assets/level-beginner.svg"), detail: "Пишу код впервые или почти впервые." },
  { id: "intermediate", image: require("../../assets/level-intermediate.svg"), detail: "Знаю основы и хочу больше практики." },
  { id: "advanced", image: require("../../assets/level-advanced.svg"), detail: "Уверенно пишу код и хочу решать более сложные задачи." },
] as const;

const titles = ["Что ты хочешь сделать?", "Какой у тебя опыт?", "Выбери курс"] as const;

function Choice({ title, detail, note, image, selected, onPress }: {
  title: string; detail?: string; note?: string; image?: number; selected: boolean; onPress: () => void;
}) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={title} aria-checked={selected} accessibilityState={{ checked: selected }}
      style={({ pressed }) => [styles.card, local.choice, selected && local.selected, pressed && styles.dimmed]} onPress={onPress}>
      {image && <Image accessible={false} source={image} contentFit="contain" style={local.icon} />}
      <View style={local.choiceText}>
        <Text style={styles.actionLabel}>{title}</Text>
        {detail && <Text style={styles.muted}>{detail}</Text>}
        {note && <Text style={styles.muted}>{note}</Text>}
      </View>
      <View accessible={false} style={[local.radio, selected && local.radioSelected]} />
    </Pressable>
  );
}

export default function Onboarding() {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const editingPlan = from === "plan";
  const needsSignIn = emailSignInAvailable && !editingPlan && from !== "account";
  const active = useActiveCourse();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [goal, setGoal] = useState<LearningGoal>();
  const [pickedLevel, setLevel] = useState<CourseLevel>();
  const [pickedCourse, setCourse] = useState<CourseId>();
  const [showAll, setShowAll] = useState(false);
  const [opacity] = useState(() => new Animated.Value(1));
  const level = pickedLevel ?? active.level;
  const recommendations = goal ? recommendCourses(goal, level) : [];
  const selectedCourse = pickedCourse ?? recommendations[0]?.id;
  const otherCourses = availableCourses.filter(course => !recommendations.some(item => item.id === course.id));

  useEffect(() => {
    let active = true;
    const reduced = Platform.OS === "web" && typeof window !== "undefined"
      ? Promise.resolve(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      : AccessibilityInfo.isReduceMotionEnabled();
    void reduced.then(enabled => {
      if (!active || enabled) return;
      opacity.setValue(0.65);
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== "web" }).start();
    }).catch(() => undefined);
    return () => { active = false; opacity.stopAnimation(); opacity.setValue(1); };
  }, [opacity, step]);

  async function submit() {
    if (!selectedCourse || !await active.selectCourse(selectedCourse, level)) return;
    if (needsSignIn) {
      router.push({ pathname: "/sign-in", params: { from: "onboarding" } });
    } else {
      if (editingPlan) cancelCourseSelection();
      router.replace(finishCourseSelection());
    }
  }

  return (
    <Screen key={step} menu={false}>
      <Animated.View style={[local.content, { opacity }]}>
        <View style={local.top}>
          {step === 0 ? (
            <Link href={editingPlan ? "/profile" : from === "account" ? "/lessons" : "/welcome"} asChild>
              <Pressable accessibilityRole="link" accessibilityLabel="Назад" style={local.back} onPress={cancelCourseSelection}>
                <Image source={require("../../assets/onboarding-back.png")} contentFit="contain" style={local.backIcon} />
              </Pressable>
            </Link>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Назад" disabled={active.saving}
              style={local.back} onPress={() => setStep(step === 2 ? 1 : 0)}>
              <Image source={require("../../assets/onboarding-back.png")} contentFit="contain" style={local.backIcon} />
            </Pressable>
          )}
          <View style={local.track} accessibilityRole="progressbar" accessibilityLabel="Подбор курса"
            accessibilityValue={{ min: 0, max: 3, now: step + 1 }}>
            <View style={[local.progress, { width: `${(step + 1) / 3 * 100}%` }]} />
          </View>
          <Text style={styles.muted}>{step + 1} из 3</Text>
        </View>

        <Text accessibilityRole="header" style={styles.title}>{titles[step]}</Text>
        {step === 0 && (
          <>
            <View accessibilityRole="radiogroup" accessibilityLabel="Цель обучения" style={local.list}>
              {goalIds.map(id => (
                <Choice key={id} {...learningGoals[id]} selected={goal === id} onPress={() => {
                  if (goal !== id) { setCourse(undefined); setShowAll(false); }
                  setGoal(id);
                }} />
              ))}
            </View>
            <Action label="Продолжить" disabled={!goal} onPress={() => setStep(1)} />
          </>
        )}

        {step === 1 && (
          <>
            <View accessibilityRole="radiogroup" accessibilityLabel="Опыт программирования" style={local.list}>
              {levels.map(option => (
                <Choice key={option.id} title={courseLevels[option.id]} image={option.image} detail={option.detail}
                  selected={level === option.id} onPress={() => {
                    if (level !== option.id) { setCourse(undefined); setShowAll(false); }
                    setLevel(option.id);
                  }} />
              ))}
            </View>
            <Action label="Показать курсы" disabled={!active.ready && !pickedLevel} onPress={() => setStep(2)} />
          </>
        )}

        {step === 2 && goal && (
          <>
            <View style={[styles.card, local.summary]}>
              <Text style={styles.actionLabel}>{learningGoals[goal].title}</Text>
              <Text style={styles.muted}>Уровень «{courseLevels[level]}»</Text>
            </View>
            <View accessibilityRole="radiogroup" accessibilityLabel="Курс" style={local.list}>
              <Text accessibilityRole="header" style={styles.subtitle}>Подходят для твоей цели</Text>
              {recommendations.map(course => (
                <Choice key={course.id} title={course.title} detail={course.reason} note={`Уроков: ${course.lessons}`}
                  image={courseIcons[course.id]} selected={selectedCourse === course.id} onPress={() => setCourse(course.id)} />
              ))}
              {showAll && (
                <>
                  <Text accessibilityRole="header" style={styles.subtitle}>Другие курсы</Text>
                  {otherCourses.map(course => (
                    <Choice key={course.id} title={course.title} note={`Уроков: ${getCourseLessonCount(course.id, level)}`}
                      image={courseIcons[course.id]} selected={selectedCourse === course.id} onPress={() => setCourse(course.id)} />
                  ))}
                </>
              )}
            </View>
            {!showAll && otherCourses.length > 0 && (
              <Pressable accessibilityRole="button" style={local.other} onPress={() => setShowAll(true)}>
                <Text style={local.link}>Все курсы</Text>
              </Pressable>
            )}
            {active.error && <Text accessibilityRole="alert" style={styles.muted}>{active.error}</Text>}
            <Action label={needsSignIn ? "Перейти ко входу" : "Начать обучение"}
              disabled={!selectedCourse || !active.ready || active.saving} onPress={() => void submit()} />
          </>
        )}
      </Animated.View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => {
  const styles = makeScreenStyles(colors);
  return StyleSheet.create({
    content: { width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center", gap: spacing.headerGap },
    top: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2 },
    back: { width: sizes.featureIcon, minHeight: sizes.buttonHeight, alignItems: "center", justifyContent: "center" },
    backIcon: { width: 20, height: 20 },
    track: { height: 6, flex: 1, borderRadius: radii.button, backgroundColor: colors.track, overflow: "hidden" },
    progress: { backgroundColor: colors.accent, height: "100%" },
    list: { gap: spacing.headerGap / 2 },
    choice: { backgroundColor: colors.surface, borderColor: colors.outline, flexDirection: "row", alignItems: "center" },
    choiceText: { flex: 1, minWidth: 0, gap: 3 },
    selected: { borderColor: colors.primary, backgroundColor: colors.warmSurface },
    radio: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.outline },
    radioSelected: { borderWidth: 5, borderColor: colors.brand },
    icon: { width: sizes.featureIcon, height: sizes.featureIcon },
    summary: { backgroundColor: colors.warmSurface },
    other: { minHeight: sizes.buttonHeight, alignSelf: "flex-start", justifyContent: "center" },
    link: { ...styles.body, textDecorationLine: "underline" },
  });
});
