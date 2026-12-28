import { Link, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import type { ComponentRef } from "react";
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";

import { maxQuestionLength, recentExchanges } from "../assistant/context";
import { AssistantReply } from "../assistant/reply";
import { allLessons } from "../learning/lessons";
import type { Lesson } from "../learning/lessons";
import { radii, sizes, spacing } from "../theme/tokens";
import { themedStyles, useTheme } from "../theme/theme";
import { Screen, makeScreenStyles, useScreenStyles } from "../ui/screen";

const sameOrigin = Platform.OS === "web" && process.env.EXPO_PUBLIC_BUILDLY_STATIC_DEMO !== "1";
const endpoint = __DEV__ && sameOrigin ? "/api/assistant" :
  process.env.EXPO_PUBLIC_ASSISTANT_URL || (sameOrigin ? "/api/assistant" : undefined);
const mascot = require("../../assets/avatar.png");

type Turn = {
  question: string;
  reply: { kind: "pending" } | { kind: "answer"; text: string } |
    { kind: "error"; text: string; signIn: boolean };
};

export default function Assistant() {
  const { lesson, choice } = useLocalSearchParams<{ lesson?: string; choice?: string }>();
  const currentLesson = allLessons.find(item => item.id === lesson);
  const selectedChoice = choice === undefined ? undefined : Number(choice);
  return <Chat key={JSON.stringify([currentLesson?.id, selectedChoice])} lesson={currentLesson} choice={selectedChoice} />;
}

function Chat({ lesson, choice }: { lesson?: Lesson; choice?: number }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { colors } = useTheme();
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const request = useRef<AbortController | null>(null);
  const timeline = useRef<ComponentRef<typeof ScrollView>>(null);
  const pending = turns.at(-1)?.reply.kind === "pending";
  const suggestions = lesson
    ? ["Дай подсказку к заданию", "Разбери пример из урока", "Объясни тему простыми словами"]
    : ["Чем let отличается от const?", "Как работают массивы?", "Объясни, что такое функция"];

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, []);

  async function send(question: string, retryIndex?: number) {
    const text = question.trim();
    if (!endpoint || request.current || !text) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 30_000);
    const index = retryIndex ?? turns.length;
    const previousTurns = recentExchanges(turns.slice(0, index).flatMap(turn =>
      turn.reply.kind === "answer" ? [{ question: turn.question, answer: turn.reply.text }] : [],
    ));
    const wait: Turn = { question: text, reply: { kind: "pending" } };
    setTurns(current => retryIndex === undefined ? [...current, wait] :
      current.map((turn, position) => position === index ? wait : turn));
    if (retryIndex === undefined) setDraft("");

    function settle(reply: Turn["reply"]) {
      if (request.current !== controller) return;
      setTurns(current => current.map((turn, position) => position === index ? { ...turn, reply } : turn));
    }

    let signIn = false;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ question: text, lessonId: lesson?.id, choice, previousTurns }),
      });
      signIn = response.status === 401 && !__DEV__ && endpoint === "/api/assistant";
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "ИИ-ассистент временно недоступен.");
      const answer = typeof result?.answer === "string" ? result.answer.trim() : "";
      if (!answer) throw new Error("Сервис не вернул ответ.");
      settle({ kind: "answer", text: answer });
    } catch (issue) {
      settle({
        kind: "error", signIn,
        text: controller.signal.aborted ? "Ответ занял слишком много времени." :
          issue instanceof Error ? issue.message : "Не удалось получить ответ.",
      });
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView style={local.frame} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={local.header}>
          <View style={local.avatar}><Image source={mascot} resizeMode="contain" style={local.avatarImage} /></View>
          <View style={local.heading}>
            <Text accessibilityRole="header" style={local.title}>ИИ-ассистент</Text>
            <Text style={styles.muted}>{lesson ? "Урок · " + lesson.title : "Помощник по программированию"}</Text>
          </View>
        </View>

        <ScrollView ref={timeline} style={local.timeline}
          contentContainerStyle={[local.messages, !turns.length && local.emptyScroll]}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => { if (turns.length) timeline.current?.scrollToEnd({ animated: true }); }}>
          {!turns.length && (
            <View style={local.empty}>
              <View style={local.hero}><Image source={mascot} resizeMode="contain" style={local.heroImage} /></View>
              <Text style={[styles.subtitle, local.center]}>Разберёмся вместе</Text>
              <Text style={[styles.muted, local.center]}>Спроси про код или попроси подсказку к заданию.</Text>
              {!!endpoint && (
                <View style={local.suggestions}>
                  {suggestions.map(question => (
                    <Pressable key={question} accessibilityRole="button" onPress={() => void send(question)}
                      style={({ pressed }) => [local.suggestion, pressed && styles.dimmed]}>
                      <Text style={styles.body}>{question}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}
          {turns.map(({ question, reply }, index) => (
            <View key={index} style={local.turn}>
              <View style={local.question}>
                <Text accessibilityLabel={"Ты: " + question} selectable style={styles.body}>{question}</Text>
              </View>
              <View style={local.answerRow}>
                <View style={[local.avatar, local.replyAvatar]}>
                  <Image source={mascot} resizeMode="contain" style={local.avatarImage} />
                </View>
                <View style={local.answer} accessibilityLiveRegion="polite">
                  {reply.kind === "answer" && <AssistantReply text={reply.text} />}
                  {reply.kind === "pending" && (
                    <View style={local.wait}>
                      <ActivityIndicator size="small" color={colors.brand} />
                      <Text style={styles.muted}>Готовим ответ…</Text>
                    </View>
                  )}
                  {reply.kind === "error" && (
                    <>
                      <Text accessibilityRole="alert" style={styles.body}>{reply.text}</Text>
                      {reply.signIn ? (
                        <Link href="/sign-in" style={local.retry}>Войти в Buildly</Link>
                      ) : index === turns.length - 1 && (
                        <Pressable accessibilityRole="button" onPress={() => void send(question, index)} style={local.retryAction}>
                          <Text style={local.retry}>Повторить запрос</Text>
                        </Pressable>
                      )}
                    </>
                  )}
                </View>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={local.composer}>
          {!endpoint && <Text style={styles.muted}>Сервер помощника ещё не подключён.</Text>}
          <View style={local.inputBar}>
            <TextInput accessibilityLabel="Сообщение помощнику" placeholder="Напиши вопрос…" multiline
              placeholderTextColor={colors.textMuted} style={local.input} maxLength={maxQuestionLength}
              editable={Boolean(endpoint)} value={draft} onChangeText={setDraft} />
            <Pressable accessibilityRole="button" accessibilityLabel="Отправить сообщение"
              disabled={!endpoint || pending || !draft.trim()} onPress={() => void send(draft)}
              style={({ pressed }) => [local.send, (!endpoint || pending || !draft.trim() || pressed) && styles.dimmed]}>
              <Text style={local.arrow}>↑</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => {
  const styles = makeScreenStyles(colors);
  return StyleSheet.create({
    frame: { flex: 1, minHeight: 0, width: "100%", maxWidth: sizes.mobileFrameWidth * 1.5, alignSelf: "center" },
    header: {
      flexDirection: "row", alignItems: "center", gap: spacing.headerGap * 0.75,
      paddingHorizontal: spacing.headerGap, paddingVertical: spacing.headerGap * 0.75,
      borderBottomWidth: 1, borderColor: colors.border,
    },
    avatar: {
      width: sizes.buttonHeight, height: sizes.buttonHeight, padding: 8, flexShrink: 0,
      backgroundColor: colors.warmSurface, borderRadius: radii.button,
    },
    avatarImage: { width: "100%", height: "100%" },
    heading: { flexShrink: 1, gap: 2 },
    title: { color: colors.text, fontSize: 20, fontWeight: "700" },
    timeline: { flex: 1, minHeight: 0 },
    messages: { gap: spacing.headerGap, padding: spacing.headerGap },
    emptyScroll: { flexGrow: 1, justifyContent: "center" },
    empty: { alignItems: "center", gap: spacing.headerGap * 0.75, paddingVertical: spacing.headerGap },
    hero: { width: 82, height: 82, padding: spacing.headerGap, borderRadius: radii.button * 2, backgroundColor: colors.warmSurface },
    heroImage: { width: "100%", height: "100%" },
    center: { textAlign: "center" },
    suggestions: { gap: spacing.headerGap / 2, width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center" },
    suggestion: {
      minHeight: sizes.buttonHeight, justifyContent: "center", paddingHorizontal: spacing.headerGap * 0.75,
      borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.surface, borderRadius: radii.button,
    },
    turn: { gap: spacing.headerGap * 0.75 },
    question: {
      alignSelf: "flex-end", maxWidth: "86%", padding: spacing.headerGap * 0.75,
      borderRadius: radii.button, borderBottomRightRadius: radii.featureIcon / 2, backgroundColor: colors.warmSurface,
    },
    answerRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.headerGap / 2 },
    replyAvatar: { width: 32, height: 32, padding: 5, borderRadius: radii.featureIcon },
    answer: {
      flexShrink: 1, minWidth: 0, gap: spacing.headerGap / 2, padding: spacing.headerGap * 0.75,
      backgroundColor: colors.surface, borderColor: colors.outline, borderWidth: 1,
      borderRadius: radii.button, borderTopLeftRadius: radii.featureIcon / 2,
    },
    wait: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2 },
    retry: { ...styles.body, fontWeight: "700", textDecorationLine: "underline" },
    retryAction: { alignSelf: "flex-start", minHeight: sizes.buttonHeight, justifyContent: "center" },
    composer: { paddingHorizontal: spacing.headerGap, paddingVertical: spacing.headerGap / 2, gap: spacing.headerGap / 2 },
    inputBar: {
      flexDirection: "row", alignItems: "flex-end", gap: spacing.headerGap / 2,
      backgroundColor: colors.surface, borderColor: colors.outline, borderWidth: 1, borderRadius: radii.button,
      padding: spacing.headerGap / 4,
    },
    input: {
      ...styles.body, flex: 1, minHeight: sizes.buttonHeight, maxHeight: sizes.buttonHeight * 2,
      paddingHorizontal: spacing.headerGap / 2, paddingVertical: spacing.headerGap * 0.75,
      ...Platform.select({ web: { outlineColor: colors.accent, borderRadius: radii.featureIcon } }),
    },
    send: {
      width: sizes.buttonHeight, height: sizes.buttonHeight, backgroundColor: colors.primary, borderRadius: radii.featureIcon,
      alignItems: "center", justifyContent: "center",
    },
    arrow: { color: colors.onPrimary, fontSize: 24, fontWeight: "700" },
  });
});
