import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { radii, sizes, spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, makeScreenStyles, useScreenStyles } from "../ui/screen";
import { LessonMascot } from "./lesson-mascot";
import { isWarmupCorrect } from "./lesson-warmups";
import type { LessonWarmup as Warmup } from "./lesson-warmups";

export function LessonWarmup({ warmup, onContinue }: { warmup: Warmup; onContinue: () => void }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const [choices, setChoices] = useState<(string | undefined)[]>(() => warmup.answers.map(() => undefined));
  const [active, setActive] = useState(0);
  const [result, setResult] = useState<"correct" | "incorrect">();
  const correct = result === "correct";
  const complete = choices.every(choice => choice !== undefined);

  function choose(token: string) {
    const next = [...choices];
    next[active] = token;
    const empty = next.indexOf(undefined);
    setChoices(next);
    if (empty >= 0) setActive(empty);
    setResult(undefined);
  }

  return (
    <View style={local.content}>
      <View style={[styles.card, local.coach]}>
        <LessonMascot mood={correct ? "success" : result === "incorrect" ? "retry" : "ready"} style={local.mascot} />
        <View style={local.coachText}>
          <Text accessibilityRole="header" style={styles.subtitle}>Собери код</Text>
          <Text style={styles.body}>{warmup.instruction}</Text>
        </View>
      </View>
      <View style={[styles.card, local.board]}>
        <Text style={[styles.muted, local.languageLabel]}>JavaScript</Text>
        {warmup.lines.map((line, lineIndex) => (
          <View key={lineIndex} style={local.line}>
            <Text style={[local.code, local.number]} accessibilityElementsHidden importantForAccessibility="no">{lineIndex + 1}</Text>
            <View style={local.fragments}>
              {line.split(/\{(\d+)\}/).map((part, index) => {
                if (index % 2 === 0) return part ? <Text style={[local.code, local.boardCode]} key={index}>{part}</Text> : null;
                const slot = Number(part);
                const selected = !correct && active === slot;
                return (
                  <Pressable key={index} accessibilityRole="button"
                    accessibilityLabel={`Пропуск ${slot + 1}: ${choices[slot] ?? "пусто"}`}
                    accessibilityState={{ selected, disabled: correct }}
                    disabled={correct} onPress={() => setActive(slot)} style={[local.slot, selected && local.selected, correct && local.solved]}>
                    <Text style={local.code}>{choices[slot] ?? "___"}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </View>
      {!correct && (
        <>
          <Text style={styles.muted} accessibilityLiveRegion="polite">Заполняем пропуск {active + 1} из {choices.length}</Text>
          <View style={local.tokens}>
            {warmup.options.map(token => (
              <Pressable key={token} accessibilityRole="button" onPress={() => choose(token)} style={local.token}>
                <Text style={local.code}>{token}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      <View accessibilityLiveRegion="polite">
        {result === "incorrect" && <Text style={styles.body}>{warmup.hint}</Text>}
        {correct && (
          <View style={[styles.card, local.solved]}>
            <Text style={styles.muted}>Ожидаемый вывод</Text>
            <Text style={local.code}>{warmup.output}</Text>
          </View>
        )}
      </View>
      <Action label={correct ? "К тесту" : "Проверить сборку"} disabled={!complete} onPress={correct ? onContinue : () => {
        setResult(isWarmupCorrect(warmup, choices) ? "correct" : "incorrect");
      }} />
      {!correct && (
        <Pressable accessibilityRole="button" onPress={onContinue} style={local.skip}>
          <Text style={local.link}>Пропустить разминку</Text>
        </Pressable>
      )}
    </View>
  );
}

const useLocalStyles = themedStyles(colors => {
  const styles = makeScreenStyles(colors);
  return StyleSheet.create({
    content: { gap: spacing.headerGap * 0.75 },
    coach: { backgroundColor: colors.warmSurface, flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2 },
    mascot: { width: 58, height: 58 },
    coachText: { flex: 1, gap: 4 },
    board: { backgroundColor: colors.codeSurface, borderColor: colors.codeEdge, gap: 4 },
    line: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 34 },
    languageLabel: { color: colors.codeMuted, fontWeight: "700" },
    boardCode: { color: colors.codeText },
    number: { color: colors.codeMuted, width: 16 },
    fragments: { flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
    code: { color: colors.text, fontFamily: "monospace", fontSize: 14, lineHeight: 21 },
    slot: {
      minHeight: 34, minWidth: 42, borderRadius: radii.featureIcon, borderWidth: 1,
      borderColor: colors.outline, paddingHorizontal: 6, alignItems: "center", justifyContent: "center",
      backgroundColor: colors.warmSurface,
    },
    selected: { borderWidth: 2, borderColor: colors.accent },
    solved: { borderColor: colors.success, backgroundColor: colors.successSurface },
    tokens: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    token: { minHeight: sizes.buttonHeight, minWidth: sizes.buttonHeight, borderRadius: radii.button,
      borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.surface,
      alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
    skip: { alignSelf: "center", minHeight: sizes.buttonHeight, justifyContent: "center" },
    link: { ...styles.body, textDecorationLine: "underline" },
  });
});
