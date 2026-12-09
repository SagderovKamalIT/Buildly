import { Image, StyleSheet, Text, View } from "react-native";

import { findNextLesson } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { colors, spacing } from "../theme/tokens";
import { ActionLink, Screen, styles } from "../ui/screen";

export default function Home() {
  const { completed, ready, error } = useProgress();
  const next = ready ? findNextLesson(completed) : undefined;

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Главная</Text>
      <Text style={styles.body}>Ты готов начать путь в программировании</Text>
      <Image source={require("../../assets/home-mascot.png")} resizeMode="contain"
        accessibilityLabel="Персонаж Buildly изучает JavaScript" style={local.illustration} />
      <View style={local.card}>
        <Text style={local.heading}>Твой старт</Text>
        <View style={local.row}>
          <Image source={require("../../assets/javascript.png")} style={local.icon} />
          <View>
            <Text style={local.caption}>Язык программирования</Text>
            <Text style={local.value}>JavaScript</Text>
          </View>
        </View>
        <View style={local.divider} />
        <View style={local.row}>
          <View style={local.levelIcon}>
            <Image source={require("../../assets/level.png")} style={local.levelImage} />
          </View>
          <View>
            <Text style={local.caption}>Уровень</Text>
            <Text style={local.value}>Новичок</Text>
          </View>
        </View>
      </View>
      {error && <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>}
      {next ? (
        <ActionLink href={{ pathname: "/lesson/[id]", params: { id: next.id } }}
          label={completed.length ? "Продолжить обучение" : "Начать обучение"} />
      ) : ready && (
        <>
          <Text accessibilityLiveRegion="polite" style={styles.body}>Курс JavaScript завершён!</Text>
          <ActionLink href="/lessons" label="Повторить уроки" />
        </>
      )}
      {!ready && !error && <Text style={styles.muted}>Загружаем прогресс…</Text>}
    </Screen>
  );
}

const local = StyleSheet.create({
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
});
