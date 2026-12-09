import { Text, View } from "react-native";

import { lessons } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { ActionLink, Screen, styles } from "../ui/screen";

export default function Profile() {
  const { completed, xp, ready, error } = useProgress();

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Профиль</Text>
      <Text style={styles.body}>Твой прогресс в JavaScript</Text>
      <View style={styles.card}>
        <Text style={styles.subtitle}>Buildly User</Text>
        <Text style={styles.muted}>Локальный профиль · Новичок</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.subtitle}>{ready ? `${xp} XP` : "Прогресс"}</Text>
        <Text style={styles.body}>{error ?? (ready ? `Пройдено ${completed.length} из ${lessons.length} уроков` : "Загрузка…")}</Text>
      </View>
      <ActionLink href="/lessons" label="План обучения" />
    </Screen>
  );
}
