import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, TextInput } from "react-native";

import { lessons } from "../learning/lessons";
import { Action, Screen, styles } from "../ui/screen";

const endpoint = process.env.EXPO_PUBLIC_ASSISTANT_URL;

export default function Assistant() {
  const { lesson, choice } = useLocalSearchParams<{ lesson?: string; choice?: string }>();
  const currentLesson = lessons.find(item => item.id === lesson);
  const [code, setCode] = useState("");
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function ask() {
    if (!endpoint || pending || !question.trim() || !code.trim()) return;
    setPending(true);
    setError("");
    setReply("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${code.trim()}`, "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ question, lessonId: currentLesson?.id, choice: choice === undefined ? undefined : Number(choice) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Сервис недоступен.");
      if (typeof result.answer !== "string") throw new Error("Сервис не вернул ответ.");
      setReply(result.answer);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Не удалось получить ответ.");
    } finally {
      clearTimeout(timeout);
      setPending(false);
    }
  }

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>ИИ-ассистент</Text>
      <Text style={styles.body}>{currentLesson ? `Урок: ${currentLesson.title}` : "Задай вопрос по JavaScript"}</Text>
      {!endpoint && <Text style={styles.muted}>Адрес сервера ИИ ещё не настроен.</Text>}
      <TextInput accessibilityLabel="Код доступа к ИИ" placeholder="Код доступа" secureTextEntry autoCapitalize="none"
        style={[styles.card, styles.input]} value={code} onChangeText={setCode} maxLength={128} />
      <TextInput accessibilityLabel="Вопрос по JavaScript" placeholder="Что тебе непонятно?" multiline
        style={[styles.card, styles.input]} value={question} onChangeText={setQuestion} maxLength={1000} />
      <Action label={pending ? "Готовим ответ…" : "Спросить"} disabled={!endpoint || pending || !question.trim() || !code.trim()} onPress={() => void ask()} />
      {!!error && <Text accessibilityRole="alert" style={styles.body}>{error}</Text>}
      {!!reply && <Text accessibilityLiveRegion="polite" selectable style={styles.card}>{reply}</Text>}
    </Screen>
  );
}
