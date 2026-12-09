import { Image, Text, View } from "react-native";

import { useProgress } from "../learning/progress";
import { ActionLink, Screen, styles } from "../ui/screen";

export default function Home() {
  const { completed, xp, ready, error } = useProgress();

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Главная</Text>
      <Text style={styles.body}>Ты готов начать путь в программировании</Text>
      <Image source={require("../../assets/home-mascot.png")} resizeMode="contain"
        accessibilityLabel="Персонаж Buildly изучает JavaScript" style={{ width: "100%", aspectRatio: 402 / 210 }} />
      <View style={styles.card}>
        <Text style={styles.subtitle}>Твой старт</Text>
        <Text style={styles.muted}>Язык программирования</Text>
        <Image source={require("../../assets/javascript.png")} style={{ width: 27, height: 27 }} />
        <Text style={styles.body}>JavaScript</Text>
        <Text style={styles.muted}>Уровень</Text>
        <Image source={require("../../assets/level.png")} style={{ width: 27, height: 27 }} />
        <Text style={styles.body}>Новичок</Text>
      </View>
      <Text style={styles.body}>{error ?? (ready ? `Пройдено уроков: ${completed.length} · ${xp} XP` : "Загрузка прогресса…")}</Text>
      <ActionLink href="/lessons" label={completed.length > 0 ? "Продолжить обучение" : "Начать обучение"} />
    </Screen>
  );
}
