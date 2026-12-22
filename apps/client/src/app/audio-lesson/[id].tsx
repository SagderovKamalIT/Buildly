import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { LessonMascot } from "../../learning/lesson-mascot";
import { LessonNarration } from "../../learning/lesson-narration";
import { formatAudioTime, getLessonPodcast, lessonPodcasts } from "../../learning/lesson-podcasts";
import type { LessonPodcast } from "../../learning/lesson-podcasts";
import { getLessonModule, isLessonUnlocked } from "../../learning/lessons";
import { useProgress } from "../../learning/progress";
import { colors, sizes, spacing } from "../../theme/tokens";
import { ActionLink, Screen, styles } from "../../ui/screen";

const sources: Record<LessonPodcast["id"], number> = {
  "variables": require("../../../assets/lesson-podcasts/variables.mp3"),
  "types": require("../../../assets/lesson-podcasts/types.mp3"),
  "operators": require("../../../assets/lesson-podcasts/operators.mp3"),
  "strings": require("../../../assets/lesson-podcasts/strings.mp3"),
  "logical-operators": require("../../../assets/lesson-podcasts/logical-operators.mp3"),
  "conditions": require("../../../assets/lesson-podcasts/conditions.mp3"),
  "ternary-operator": require("../../../assets/lesson-podcasts/ternary-operator.mp3"),
  "arrays": require("../../../assets/lesson-podcasts/arrays.mp3"),
  "functions": require("../../../assets/lesson-podcasts/functions.mp3"),
};

export function generateStaticParams() {
  return lessonPodcasts.map(({ id }) => ({ id }));
}

export default function AudioLessonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { completed } = useProgress();
  const podcast = id ? getLessonPodcast(id) : undefined;
  const topic = podcast && getLessonModule(podcast.id);
  if (!podcast || !topic) {
    return <Screen><Text style={styles.title}>Аудиоурок не найден</Text><ActionLink href="/lessons" label="К карте уроков" /></Screen>;
  }
  const next = topic.steps.find(lesson => !completed.includes(lesson.id) && isLessonUnlocked(lesson.id, completed)) ?? topic.steps[0];
  return (
    <Screen>
      <View style={local.content}>
        <View style={[styles.card, local.cover]}>
          <LessonMascot mood="ready" style={local.mascot} />
          <Text style={styles.muted}>{topic.title} · {formatAudioTime(podcast.durationSeconds)}</Text>
          <Text accessibilityRole="header" style={[styles.title, local.title]}>{podcast.title}</Text>
        </View>
        <LessonNarration key={podcast.id} title="Подкаст с Билдли" timeline
          narration={{ source: sources[podcast.id], text: podcast.paragraphs.join("\n\n") }} />
        <ActionLink href={{ pathname: "/lesson/[id]", params: { id: next.id } }} label="К практике по теме" />
      </View>
    </Screen>
  );
}

const local = StyleSheet.create({
  content: { width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center", gap: spacing.headerGap },
  cover: { alignItems: "center", backgroundColor: colors.warmSurface },
  mascot: { width: 130, height: 104 },
  title: { textAlign: "center" },
});
