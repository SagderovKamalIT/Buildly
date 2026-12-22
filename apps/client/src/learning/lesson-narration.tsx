import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "../theme/tokens";
import { Action, styles } from "../ui/screen";
import type { Narration } from "./lesson-narrations";

const subscribeToClient = () => () => {};

export function LessonNarration({ narration }: { narration: Narration }) {
  const ready = useSyncExternalStore(subscribeToClient, () => true, () => false);
  return ready ? <NarrationPlayer narration={narration} /> : null;
}

function NarrationPlayer({ narration }: { narration: Narration }) {
  const player = useAudioPlayer(narration.source);
  const status = useAudioPlayerStatus(player);
  const [transcript, setTranscript] = useState(false);
  const [error, setError] = useState(false);

  useFocusEffect(useCallback(() => () => { player.pause(); }, [player]));

  const finished = status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration);
  const label = status.playing ? "Пауза" : finished ? "Прослушать снова"
    : status.currentTime > 0 ? "Продолжить" : "Послушать объяснение";

  async function toggle() {
    setError(false);
    try {
      if (status.playing) {
        player.pause();
      } else {
        if (finished) await player.seekTo(0);
        player.play();
      }
    } catch {
      setError(true);
    }
  }

  return (
    <View style={[styles.card, local.panel]}>
      <Text style={styles.muted}>Аудио от Билдли</Text>
      <Action label={label} onPress={() => void toggle()} />
      {(error || status.playbackState === "failed") && (
        <Text accessibilityRole="alert" style={styles.body}>Аудио недоступно. Открой текст объяснения.</Text>
      )}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: transcript }}
        style={local.toggle} onPress={() => setTranscript(value => !value)}>
        <Text style={local.link}>{transcript ? "Скрыть текст" : "Читать текст озвучки"}</Text>
      </Pressable>
      {transcript && <Text selectable style={styles.body}>{narration.text}</Text>}
    </View>
  );
}

const local = StyleSheet.create({
  panel: { backgroundColor: colors.surface, gap: spacing.headerGap / 2 },
  toggle: { alignSelf: "flex-start", minHeight: 36, justifyContent: "center" },
  link: { ...styles.body, textDecorationLine: "underline" },
});
