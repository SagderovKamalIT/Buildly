import { Link } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { radii, sizes, spacing } from "../theme/tokens";
import { themedStyles, useTheme } from "../theme/theme";
import { Action, Screen, makeScreenStyles, useScreenStyles } from "../ui/screen";
import { maxCodeLength } from "./code-exercises";
import type { CodeExercise } from "./code-exercises";
import type { Lesson } from "./lessons";

export function CodeExample({ text, language }: { text: string; language: string }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  return (
    <View style={[styles.card, local.codePanel]}>
      <Text style={local.language}>{language}</Text>
      <ScrollView horizontal keyboardShouldPersistTaps="handled">
        <Text selectable style={[styles.body, local.code]}>{text}</Text>
      </ScrollView>
    </View>
  );
}

type Props = {
  header: ReactNode;
  lesson: Lesson;
  exercise: CodeExercise;
  language: string;
  source: string;
  onChange: (source: string) => void;
  onReset: () => void;
  onCheck: () => void;
  pending: boolean;
  ready: boolean;
  feedback?: "incorrect" | "error";
  progressError: string | null;
  reload: () => void;
};

export function CodeWorkspace({ header, lesson, exercise, language, source, onChange, onReset, onCheck,
  pending, ready, feedback, progressError, reload }: Props) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { colors } = useTheme();
  const [example, setExample] = useState(false);
  const [hint, setHint] = useState(false);
  const result = pending ? "Проверяем ответ…" : progressError ?? (feedback === "incorrect"
    ? "Решение пока не прошло проверку. Исправь код и попробуй снова."
    : feedback === "error" ? "Не удалось сохранить ответ. Попробуй ещё раз."
      : ready ? "Здесь появится результат проверки." : "Загружаем прогресс…");

  return (
    <Screen contentStyle={local.screen}>
      {header}
      <View style={local.workspace}>
        <View style={[styles.card, local.panel, local.brief]}>
          <Text style={styles.muted}>✓ Тест пройден · {lesson.title}</Text>
          <Text accessibilityRole="header" style={styles.subtitle}>{exercise.title}</Text>
          <Text style={styles.body}>{exercise.instruction}</Text>
          {exercise.starter && (
            <View style={local.group}>
              <Text style={styles.muted}>Исходный фрагмент</Text>
              <CodeExample text={exercise.starter} language={language} />
            </View>
          )}
          <View style={local.tools}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: example }}
              style={local.tool} onPress={() => setExample(value => !value)}>
              <Text style={local.link}>{example ? "Скрыть пример" : "К примеру"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: hint }}
              style={local.tool} onPress={() => setHint(value => !value)}>
              <Text style={local.link}>{hint ? "Скрыть подсказку" : "Подсказка"}</Text>
            </Pressable>
            <Link href={{ pathname: "/assistant", params: { lesson: lesson.id } }} asChild>
              <Pressable accessibilityRole="link" style={local.tool}><Text style={local.link}>Спросить ИИ</Text></Pressable>
            </Link>
          </View>
          {example && (
            <View style={local.group}>
              <Text style={styles.body}>{lesson.theory}</Text>
              <CodeExample text={lesson.exampleCode ?? lesson.code} language={language} />
            </View>
          )}
          {hint && <Text style={styles.body}>{exercise.hint}</Text>}
        </View>
        <View style={local.practice}>
          <View style={local.editorPanel}>
            <View style={local.editorBar}>
              <Text accessibilityRole="header" style={local.editorTitle}>Твой код</Text>
              <Text style={local.language}>{language}</Text>
            </View>
            <TextInput accessibilityLabel={`Твой код ${language}`} placeholder="Напиши свой код здесь…"
              placeholderTextColor={colors.codeMuted} multiline autoCapitalize="none" autoCorrect={false}
              editable={!pending} value={source} maxLength={maxCodeLength} onChangeText={onChange}
              style={[styles.body, local.code, local.editor]} />
            <View style={local.editorBar}>
              <Pressable accessibilityRole="button" disabled={pending || !source} onPress={onReset}
                style={[local.tool, (pending || !source) && styles.dimmed]}>
                <Text style={[local.link, local.editorLink]}>Сбросить код</Text>
              </Pressable>
              <Action label={pending ? "Проверяем…" : "Проверить"} disabled={!ready || pending || !source.trim()} onPress={onCheck} />
            </View>
          </View>
          <View style={[styles.card, local.panel, !!feedback && local.resultAlert]}>
            <Text accessibilityRole="header" style={styles.actionLabel}>Результат проверки</Text>
            <Text accessibilityLiveRegion="polite" accessibilityRole={feedback || progressError ? "alert" : undefined}
              style={styles.body}>{result}</Text>
            {progressError && <Action label="Повторить загрузку прогресса" onPress={reload} />}
          </View>
        </View>
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => {
  const styles = makeScreenStyles(colors);
  return StyleSheet.create({
    screen: { maxWidth: sizes.mobileFrameWidth * 3, paddingHorizontal: spacing.headerGap },
    workspace: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: spacing.headerGap },
    panel: { backgroundColor: colors.surface, borderColor: colors.outline, gap: spacing.headerGap / 2 },
    brief: { flexBasis: 320, flexGrow: 1, flexShrink: 1, minWidth: 0, maxWidth: "100%" },
    practice: { flexBasis: 420, flexGrow: 2, flexShrink: 1, minWidth: 0, maxWidth: "100%", gap: spacing.headerGap },
    group: { gap: spacing.headerGap / 2, minWidth: 0 },
    tools: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.headerGap },
    tool: { minHeight: sizes.buttonHeight, justifyContent: "center" },
    link: { ...styles.body, textDecorationLine: "underline" },
    editorPanel: { backgroundColor: colors.codeSurface, borderColor: colors.codeEdge, borderWidth: 1, borderRadius: radii.button, overflow: "hidden" },
    editorBar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8,
      paddingHorizontal: spacing.headerGap, paddingVertical: spacing.headerGap / 2 },
    editorTitle: { ...styles.subtitle, color: colors.codeText },
    language: { ...styles.muted, color: colors.codeMuted, fontWeight: "700" },
    editorLink: { color: colors.codeMuted },
    editor: { minHeight: 208, textAlignVertical: "top", padding: spacing.headerGap, borderColor: colors.codeEdge, borderTopWidth: 1, borderBottomWidth: 1 },
    codePanel: { backgroundColor: colors.codeSurface, borderColor: colors.codeEdge },
    code: { color: colors.codeText, fontFamily: "monospace" },
    resultAlert: { borderColor: colors.brand, backgroundColor: colors.warmSurface },
  });
});
