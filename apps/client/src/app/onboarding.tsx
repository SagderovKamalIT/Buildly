import { Image } from "expo-image";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { cancelCourseSelection, finishCourseSelection } from "../learning/course-entry";
import { useActiveCourse } from "../learning/active-course";
import { availableCourses } from "../learning/lessons";
import { colors, radii, spacing } from "../theme/tokens";
import { Action, Screen, styles } from "../ui/screen";

const languages = [
  { title: "JavaScript", image: require("../../assets/javascript.png") },
  { title: "Python", image: require("../../assets/python.png") },
  { title: "TypeScript", image: require("../../assets/typescript.png") },
  { title: "Java", image: require("../../assets/java.png"), detail: "Пока недоступен" },
  { title: "C#", image: require("../../assets/csharp.png"), detail: "Пока недоступен" },
  { title: "Go", image: require("../../assets/go.png"), detail: "Пока недоступен" },
];

const levels = [
  { title: "Новичок", image: require("../../assets/level-beginner.svg"), detail: "Пишу код впервые или почти впервые" },
  { title: "Средний", image: require("../../assets/level-intermediate.svg"), detail: "Знаю основы, хочу практиковаться" },
  { title: "Продвинутый", image: require("../../assets/level-advanced.svg"), detail: "Уверенно пишу код, хочу расти дальше" },
];

type Option = { title: string; image: number; detail?: string };

function Options({ options, selected, onSelect }: {
  options: readonly Option[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <View style={local.grid}>
      {options.map(option => (
        <Pressable key={option.title} accessibilityRole="radio"
          accessibilityLabel={option.title}
          aria-checked={selected === option.title}
          onPress={() => onSelect(option.title)}
          style={[local.tile, selected === option.title && local.selected]}>
          <Image source={option.image} contentFit="contain" style={local.icon} />
          <Text style={local.option}>{option.title}</Text>
          {option.detail && <Text style={local.detail}>{option.detail}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

export default function Onboarding() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const editingPlan = from === "plan";
  const active = useActiveCourse();
  const [selectedLanguage, setLanguage] = useState<string>();
  const language = selectedLanguage ?? availableCourses.find(course => course.id === active.courseId)?.title ?? "JavaScript";
  const [level, setLevel] = useState("Новичок");
  const course = level === "Новичок" ? availableCourses.find(option => option.title === language) : undefined;

  return (
    <Screen menu={false}>
      <View style={local.content}>
        <View style={local.top}>
          <Link href={editingPlan ? "/profile" : "/welcome"} asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="Назад" style={local.back} onPress={cancelCourseSelection}>
              <Image source={require("../../assets/onboarding-back.png")} contentFit="contain" style={local.sectionIcon} />
            </Pressable>
          </Link>
          <View style={local.track}><View style={local.progress} /></View>
        </View>
        <Text accessibilityRole="header" style={local.title}>{editingPlan ? "План обучения" : "Давай начнем!"}</Text>
        <Text style={local.subtitle}>Выбери язык программирования{"\n"}и укажи свой уровень</Text>
        <View style={local.section}>
          <View style={local.row}>
            <Image source={require("../../assets/onboarding-code.png")} contentFit="contain" style={local.sectionIcon} />
            <Text style={local.heading}>1. Выбери язык</Text>
          </View>
          <Options options={languages} selected={language} onSelect={setLanguage} />
          <View style={local.row}>
            <Image source={require("../../assets/onboarding-sparkles.png")} contentFit="contain" style={local.sparkle} />
            <Text style={local.detail}>Для новичков доступны JavaScript, Python и TypeScript.</Text>
          </View>
        </View>
        <View style={local.section}>
          <View style={local.row}>
            <Image source={require("../../assets/onboarding-level.png")} contentFit="contain" style={local.sectionIcon} />
            <Text style={local.heading}>2. Укажи свой уровень</Text>
          </View>
          <Options options={levels} selected={level} onSelect={setLevel} />
        </View>
        <View style={[styles.card, local.notice]}>
          <Image source={require("../../assets/star.png")} contentFit="contain" style={local.icon} />
          <View style={local.note}>
            <Text aria-live="polite" style={local.heading}>
              {course ? "Не переживай!" : `Выбрано: ${language} · ${level}`}
            </Text>
            <Text style={local.detail}>
              {course ? "Начни с основ и двигайся в своём темпе." : "Этот вариант пока недоступен. Можно выбрать один из начальных курсов выше."}
            </Text>
          </View>
        </View>
        {active.error && <Text accessibilityRole="alert" style={styles.muted}>{active.error}</Text>}
        <Action label={editingPlan ? "К урокам" : "Продолжить"} disabled={!course || !active.ready || active.saving}
          onPress={async () => {
            if (!course || !await active.selectCourse(course.id)) return;
            if (editingPlan) cancelCourseSelection();
            router.replace(finishCourseSelection());
          }} />
      </View>
    </Screen>
  );
}

const local = StyleSheet.create({
  content: { width: "100%", maxWidth: 336, alignSelf: "center", gap: 20 },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  track: { height: 4, flex: 1, borderRadius: 2, backgroundColor: colors.track },
  progress: { width: "17%", height: 4, borderRadius: 2, backgroundColor: colors.accent },
  title: { color: colors.text, fontSize: 24, fontWeight: "700", textAlign: "center" },
  subtitle: { color: colors.text, fontSize: 12, lineHeight: 20, textAlign: "center" },
  section: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  heading: { color: colors.text, fontSize: 13, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  tile: { width: "31%", minHeight: 91, padding: 8, gap: 6, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.outline, borderRadius: radii.button },
  selected: { borderColor: colors.accent, backgroundColor: colors.surface },

  icon: { width: 38, height: 40 },
  sectionIcon: { width: 20, height: 20 },
  sparkle: { width: 12, height: 12 },
  option: { color: colors.text, fontSize: 12, textAlign: "center" },
  detail: { color: colors.textMuted, fontSize: 10, lineHeight: 14, textAlign: "center" },
  notice: { flexDirection: "row", backgroundColor: colors.warmSurface, alignItems: "center" },
  note: { flex: 1, gap: 3, alignItems: "flex-start" },
});
