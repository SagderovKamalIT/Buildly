import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { LessonMascot } from "../../learning/lesson-mascot";
import { LessonNarration } from "../../learning/lesson-narration";
import { formatAudioTime, getLessonPodcast, lessonPodcasts } from "../../learning/lesson-podcasts";
import type { LessonPodcast } from "../../learning/lesson-podcasts";
import { getLessonModule, isLessonUnlocked } from "../../learning/lessons";
import { PodcastMatching } from "../../learning/podcast-matching";
import { useProgress } from "../../learning/progress";
import { radii, sizes, spacing } from "../../theme/tokens";
import { themedStyles } from "../../theme/theme";
import { Action, ActionLink, Screen, useScreenStyles } from "../../ui/screen";

type Stage = "listen" | "match" | "result";
const stages = ["listen", "match", "result"] as const;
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
  const styles = useScreenStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { completed } = useProgress();
  const podcast = id ? getLessonPodcast(id) : undefined;
  const topic = podcast && getLessonModule(podcast.id);
  if (!podcast || !topic) {
    return <Screen><Text style={styles.title}>Аудиоурок не найден</Text><ActionLink href="/lessons" label="К карте уроков" /></Screen>;
  }
  const next = topic.steps.find(lesson => !completed.includes(lesson.id) && isLessonUnlocked(lesson.id, completed)) ?? topic.steps[0];
  return <PodcastLesson key={podcast.id} podcast={podcast} topic={topic.title} nextId={next.id} />;
}

function PodcastLesson({ podcast, topic, nextId }: { podcast: LessonPodcast; topic: string; nextId: string }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const [stage, setStage] = useState<Stage>("listen");
  const step = stages.indexOf(stage) + 1;
  return (
    <Screen key={stage} menu={false}>
      <View style={local.content}>
        <View style={local.header}>
          <Link href={{ pathname: "/lessons", params: { course: "javascript" } }} replace asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="К карте уроков" style={local.close}>
              <Text style={styles.subtitle}>×</Text>
            </Pressable>
          </Link>
          <View style={local.headerProgress}>
            <Text numberOfLines={1} style={styles.muted}>{topic}</Text>
            <View style={local.segments} accessibilityRole="progressbar" accessibilityLabel="Этап аудиоурока"
              accessibilityValue={{ min: 0, max: stages.length, now: step }}>
              {stages.map((name, index) => <View key={name} style={[local.segment, index < step && local.segmentActive]} />)}
            </View>
          </View>
          <Text style={styles.muted}>{step} / {stages.length}</Text>
        </View>
        <View style={[styles.card, local.cover]}>
          <LessonMascot mood={stage === "result" ? "success" : "ready"} style={local.mascot} />
          {stage === "listen" && (
            <>
              <Text style={styles.muted}>Подкаст с Билдли · {formatAudioTime(podcast.durationSeconds)}</Text>
              <Text accessibilityRole="header" style={[styles.title, local.title]}>{podcast.title}</Text>
            </>
          )}
          {stage === "match" && <Text style={styles.actionLabel}>Что ты услышал?</Text>}
          {stage === "result" && (
            <>
              <Text accessibilityRole="header" style={[styles.title, local.title]}>Аудиоурок пройден!</Text>
              <Text style={styles.body}>Ты собрал все пары.</Text>
            </>
          )}
        </View>
        {stage === "listen" && (
          <>
            <LessonNarration title="Выпуск" timeline narration={{ source: sources[podcast.id], text: podcast.paragraphs.join("\n\n") }} />
            <Action label="К заданию" onPress={() => setStage("match")} />
          </>
        )}
        {stage === "match" && <PodcastMatching id={podcast.id} onComplete={() => setStage("result")} />}
        {stage === "result" && (
          <>
            <ActionLink href={{ pathname: "/lesson/[id]", params: { id: nextId } }} label="К практике по теме" />
            <Pressable accessibilityRole="button" onPress={() => setStage("listen")} style={local.repeat}>
              <Text style={styles.body}>Повторить аудиоурок</Text>
            </Pressable>
          </>
        )}
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  content: { width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center", gap: spacing.headerGap },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2 },
  headerProgress: { flex: 1, gap: spacing.headerGap / 2 },
  close: { width: sizes.featureIcon, minHeight: sizes.buttonHeight, alignItems: "center", justifyContent: "center" },
  segments: { flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 6, borderRadius: radii.featureIcon, backgroundColor: colors.track },
  segmentActive: { backgroundColor: colors.accent },
  cover: { alignItems: "center", backgroundColor: colors.warmSurface },
  mascot: { width: 130, height: 104 },
  title: { textAlign: "center" },
  repeat: { alignItems: "center", minHeight: sizes.buttonHeight, justifyContent: "center" },
}));
