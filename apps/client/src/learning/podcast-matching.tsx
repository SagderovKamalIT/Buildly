import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { PropsWithChildren } from "react";

import { radii, sizes, spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, makeScreenStyles, useScreenStyles } from "../ui/screen";
import type { LessonPodcast } from "./lesson-podcasts";
import { podcastMatchAudio } from "./podcast-match-audio";
import { chooseTerm, matchAnswerOrder, newMatchRound, podcastMatches, selectClue } from "./podcast-matches";

const subscribeToClient = () => () => {};
const waveHeights = [7, 13, 19, 11, 24, 16, 8, 14];

export function PodcastMatching(props: { id: LessonPodcast["id"]; onComplete: () => void }) {
  const ready = useSyncExternalStore(subscribeToClient, () => true, () => false);
  return ready ? <MatchingRound {...props} /> : null;
}

function MatchingRound({ id, onComplete }: { id: LessonPodcast["id"]; onComplete: () => void }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const pairs = podcastMatches[id];
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [round, setRound] = useState(newMatchRound);
  const [textMode, setTextMode] = useState(false);
  const [playFailed, setPlayFailed] = useState(false);
  const complete = round.matched.length === pairs.length;
  const audioFailed = playFailed || status.playbackState === "failed" || ("error" in status && Boolean(status.error));

  useFocusEffect(useCallback(() => () => player.pause(), [player]));

  function playClue(index: number) {
    setRound(current => selectClue(current, index));
    if (textMode) return;
    setPlayFailed(false);
    try {
      player.pause();
      player.replace(podcastMatchAudio[id][index]);
      player.play();
    } catch {
      setPlayFailed(true);
    }
  }

  function toggleText() {
    player.pause();
    setTextMode(value => !value);
  }

  return (
    <View style={local.exercise}>
      <Text accessibilityRole="header" style={styles.subtitle}>Найди пары</Text>
      <Text style={styles.body}>{textMode ? "Выбери подсказку и подходящее понятие." : "Послушай фрагмент и выбери подходящее понятие."}</Text>
      <View style={local.columns}>
        <View style={local.column}>
          <Text style={styles.muted}>{textMode ? "Подсказки" : "Фрагменты"}</Text>
          {pairs.map(([term, clue], index) => {
            const matched = round.matched.includes(index);
            const selected = round.selected === index;
            return (
              <MatchTile key={term} label={textMode ? clue : `Фрагмент ${index + 1}`}
                matched={matched} selected={selected} textMode={textMode} onPress={() => playClue(index)}>
                {textMode ? <Text style={local.clue}>{clue}</Text> : (
                  <View accessible={false} style={local.wave}>
                    <Text style={local.play}>{matched ? "✓" : selected && status.playing ? "♪" : "▶"}</Text>
                    {waveHeights.map((height, bar) => <View key={bar} style={[local.bar, { height }]} />)}
                  </View>
                )}
              </MatchTile>
            );
          })}
        </View>
        <View style={local.column}>
          <Text style={styles.muted}>Понятия</Text>
          {matchAnswerOrder.map(index => {
            const [term] = pairs[index];
            const matched = round.matched.includes(index);
            return (
              <MatchTile key={term} label={term} matched={matched} mistake={round.mistake === index}
                onPress={() => setRound(current => chooseTerm(current, index))}>
                <Text style={local.term}>{matched ? `✓ ${term}` : term}</Text>
              </MatchTile>
            );
          })}
        </View>
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.body}>
        {round.mistake !== null ? "Эта пара не подходит. Попробуй другое понятие."
          : round.matched.length > 0 ? `Найдено пар: ${round.matched.length} из ${pairs.length}`
            : "Выбери первый фрагмент."}
      </Text>
      {audioFailed && !textMode && <Text accessibilityRole="alert" style={styles.body}>Аудио недоступно. Можно открыть текст фрагментов.</Text>}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: textMode }} onPress={toggleText} style={local.textToggle}>
        <Text style={local.textLink}>{textMode ? "Вернуться к аудио" : "Показать текст фрагментов"}</Text>
      </Pressable>
      <Action label="К результату" disabled={!complete} onPress={onComplete} />
    </View>
  );
}

function MatchTile({ children, label, matched, selected = false, mistake = false, textMode = false, onPress }: PropsWithChildren<{
  label: string; matched: boolean; selected?: boolean; mistake?: boolean; textMode?: boolean; onPress: () => void;
}>) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={matched ? `${label}, пара найдена` : label}
      accessibilityState={{ selected, disabled: matched }} disabled={matched} onPress={onPress}
      style={({ pressed }) => [local.tile, textMode && local.longTile, selected && local.selected, mistake && local.mistake,
        matched && local.matched, pressed && styles.dimmed]}>
      {children}
    </Pressable>
  );
}

const useLocalStyles = themedStyles(colors => {
  const styles = makeScreenStyles(colors);
  return StyleSheet.create({
    exercise: { gap: spacing.headerGap / 2 },
    columns: { flexDirection: "row", gap: spacing.headerGap / 2 },
    column: { flex: 1, minWidth: 0, gap: spacing.headerGap / 2 },
    tile: {
      minHeight: sizes.buttonHeight, borderRadius: radii.button, backgroundColor: colors.surface, borderColor: colors.outline,
      borderWidth: 1, borderBottomWidth: 3, justifyContent: "center", alignItems: "center", padding: spacing.headerGap / 2,
    },
    longTile: { alignItems: "flex-start" },
    selected: { borderColor: colors.accent, backgroundColor: colors.accent + "22" },
    mistake: { borderColor: colors.brand, backgroundColor: colors.warmSurface },
    matched: { borderColor: colors.success, backgroundColor: colors.successSurface },
    wave: { flexDirection: "row", alignItems: "center", gap: 2 },
    bar: { width: 3, borderRadius: 2, backgroundColor: colors.accent },
    play: { fontSize: 16, color: colors.text, marginRight: 4 },
    clue: { ...styles.muted, color: colors.text },
    term: { ...styles.actionLabel, textAlign: "center" },
    textToggle: { minHeight: sizes.buttonHeight, alignSelf: "flex-start", justifyContent: "center" },
    textLink: { ...styles.body, textDecorationLine: "underline" },
  });
});
