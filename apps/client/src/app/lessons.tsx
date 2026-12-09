import { Link } from "expo-router";
import { Text } from "react-native";

import { lessons } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { Screen, styles } from "../ui/screen";

export default function Lessons() {
  const { completed, ready, error } = useProgress();

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Уроки</Text>
      <Text style={styles.body}>JavaScript · Новичок</Text>
      {!ready && <Text style={styles.muted}>{error ?? "Загрузка прогресса…"}</Text>}
      {lessons.map((lesson, index) => (
        <Link key={lesson.id} href={{ pathname: "/lesson/[id]", params: { id: lesson.id } }} style={styles.card}>
          <Text style={styles.subtitle}>{index + 1}. {lesson.title}</Text>
          <Text style={styles.muted}>{completed.includes(lesson.id) ? " · Пройден" : " · 20 XP"}</Text>
        </Link>
      ))}
    </Screen>
  );
}
