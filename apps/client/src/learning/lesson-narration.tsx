import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, makeScreenStyles, useScreenStyles } from "../ui/screen";
import type { Narration } from "./lesson-narrations";
import { formatAudioTime } from "./lesson-podcasts";

const subscribeToClient = () => () => {};

type NarrationProps = { narration: Narration; title?: string; timeline?: boolean };

export function LessonNarration(props: NarrationProps) {
  const ready = useSyncExternalStore(subscribeToClient, () => true, () => false);
  return ready ? <NarrationPlayer {...props} /> : null;
}

function NarrationPlayer({ narration, title = "Аудио от Билдли", timeline = false }: NarrationProps) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const player = useAudioPlayer(narration.source);
  const status = useAudioPlayerStatus(player);
  const [transcript, setTranscript] = useState(false);
  const [error, setError] = useState(false);

  useFocusEffect(useCallback(() => () => { player.pause(); }, [player]));

  const duration = Number.isFinite(status.duration) ? status.duration : 0;
  const currentTime = Math.min(duration, status.currentTime || 0);
  const finished = status.didJustFinish || (duration > 0 && currentTime >= duration);
  const label = status.playing ? "Пауза" : finished ? "Прослушать снова"
    : currentTime > 0 ? "Продолжить" : timeline ? "Слушать подкаст" : "Послушать объяснение";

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

  async function skip(offset: number) {
    try {
      await player.seekTo(Math.max(0, Math.min(duration, currentTime + offset)));
    } catch {
      setError(true);
    }
  }

  return (
    <View style={[styles.card, local.panel]}>
      <Text style={styles.muted}>{title}</Text>
      {timeline && duration > 0 && (
        <>
          <View style={local.track} accessibilityRole="progressbar" accessibilityLabel="Позиция воспроизведения"
            accessibilityValue={{ min: 0, max: Math.round(duration), now: Math.round(currentTime) }}>
            <View style={[local.fill, { width: `${currentTime / duration * 100}%` }]} />
          </View>
          <View style={local.times}>
            <Text style={styles.muted}>{formatAudioTime(currentTime)}</Text>
            <Text style={styles.muted}>{formatAudioTime(duration)}</Text>
          </View>
        </>
      )}
      <Action label={label} onPress={() => void toggle()} />
      {timeline && duration > 0 && (
        <View style={local.times}>
          <Pressable accessibilityRole="button" onPress={() => void skip(-10)} style={local.toggle}>
            <Text style={local.link}>Назад на 10 с</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => void skip(10)} style={local.toggle}>
            <Text style={local.link}>Вперёд на 10 с</Text>
          </Pressable>
        </View>
      )}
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

const useLocalStyles = themedStyles(colors => {
  const styles = makeScreenStyles(colors);
  return StyleSheet.create({
    panel: { backgroundColor: colors.surface, gap: spacing.headerGap / 2 },
    track: { height: 5, borderRadius: 3, backgroundColor: colors.track, overflow: "hidden" },
    fill: { height: "100%", backgroundColor: colors.accent },
    times: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap" },
    toggle: { alignSelf: "flex-start", minHeight: 36, justifyContent: "center" },
    link: { ...styles.body, textDecorationLine: "underline" },
  });
});
