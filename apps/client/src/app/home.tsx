import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { consumeCourseConfirmation } from "../learning/course-entry";
import { useActiveCourse } from "../learning/active-course";
import { courseIcons } from "../learning/course-icons";
import { courseLevels } from "../learning/course-levels";
import { countCourseLessons, courseCatalog, findNextLesson } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, ActionLink, Screen, useScreenStyles } from "../ui/screen";

export default function Home() {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { completed, ready, error } = useProgress();
  const active = useActiveCourse();
  const course = courseCatalog[active.courseId];
  const router = useRouter();
  const [confirmation, setConfirmation] = useState(false);
  const next = ready && active.ready ? findNextLesson(completed, course.id, active.level) : undefined;
  useFocusEffect(useCallback(() => {
    let active = true;
    queueMicrotask(() => { if (active) setConfirmation(consumeCourseConfirmation()); });
    return () => { active = false; };
  }, []));

  return (
    <Screen>
      <View style={local.content}>
        <View style={local.hero}>
          <Text accessibilityRole="header" style={local.ready}>{confirmation ? "Готово!" : "Твой курс"}</Text>
          <Text style={local.headline}>{confirmation ? "Ты готов начать путь\nв программировании" : course.title}</Text>
          {confirmation && <Text style={local.heroCopy}>Твой план обучения готов. Вперёд к знаниям!</Text>}
        </View>
        <Image source={require("../../assets/home-mascot.png")} resizeMode="contain"
          accessibilityLabel="Персонаж Buildly за ноутбуком" style={local.illustration} />
        <View style={local.card}>
          <Text style={local.heading}>{confirmation ? "Твой старт" : "План обучения"}</Text>
          <View style={local.row}>
            <Image source={courseIcons[course.id]} style={local.icon} />
            <View>
              <Text style={local.caption}>Язык программирования</Text>
              <Text style={local.value}>{course.title}</Text>
            </View>
          </View>
          <View style={local.divider} />
          <View style={local.row}>
            <View style={local.levelIcon}>
              <Image source={require("../../assets/level.png")} style={local.levelImage} />
            </View>
            <View>
              <Text style={local.caption}>Уровень</Text>
              <Text style={local.value}>{courseLevels[active.level]}</Text>
            </View>
          </View>
        </View>
        {error && <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>}
        {confirmation ? (
          <Action label="К урокам" onPress={() => router.replace("/lessons")} />
        ) : next ? (
          <ActionLink href={{ pathname: "/lesson/[id]", params: { id: next.id } }}
            label={countCourseLessons(completed, course.id, active.level) ? "Продолжить обучение" : "Начать обучение"} />
        ) : ready && active.ready && (
          <>
            <Text accessibilityLiveRegion="polite" style={styles.body}>Уровень «{courseLevels[active.level]}» завершён!</Text>
            <ActionLink href="/lessons" label="Повторить уроки" />
          </>
        )}
        {(!ready || !active.ready) && !error && <Text style={styles.muted}>Загружаем прогресс…</Text>}
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  content: { width: "100%", maxWidth: 336, alignSelf: "center", gap: spacing.headerGap },
  hero: { alignItems: "center", gap: 5, marginTop: 16 },
  ready: { color: colors.brand, fontSize: 24, fontWeight: "700" },
  headline: { color: colors.text, fontSize: 20, fontWeight: "700", textAlign: "center" },
  heroCopy: { color: colors.text, fontSize: 12, lineHeight: 18, textAlign: "center" },
  illustration: { width: "100%", aspectRatio: 402 / 210 },
  card: {
    width: "100%", maxWidth: 310, alignSelf: "center", paddingHorizontal: spacing.headerGap,
    paddingVertical: 20, borderRadius: 15, backgroundColor: colors.surface, gap: 8,
    boxShadow: "0px 0px 4px #e5e0dc",
  },
  heading: { color: colors.text, fontSize: 13, fontWeight: "700", marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap },
  icon: { width: 27, height: 27 },
  levelIcon: { width: 28, height: 27, borderRadius: 5, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  levelImage: { width: 22, height: 22 },
  caption: { color: colors.textMuted, fontSize: 10, marginBottom: 2 },
  value: { color: colors.text, fontSize: 12 },
  divider: { height: 1, backgroundColor: colors.border },
}));
