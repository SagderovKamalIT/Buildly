import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useActiveCourse } from "../learning/active-course";
import { courseLevelIds, courseLevels } from "../learning/course-levels";
import type { CourseLevel } from "../learning/course-levels";
import { getCourseSections } from "../learning/course-path";
import type { CourseNode, CourseSection } from "../learning/course-path";
import { LessonMascot } from "../learning/lesson-mascot";
import { formatAudioTime } from "../learning/lesson-podcasts";
import { availableCourses, findNextLesson, isLessonUnlocked, resolveCourseSelection } from "../learning/lessons";
import type { CourseId } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { radii, sizes, spacing } from "../theme/tokens";
import { themedStyles, useTheme } from "../theme/theme";
import { Action, Screen, makeScreenStyles, useScreenStyles } from "../ui/screen";

type NodeState = "current" | "complete" | "open" | "locked";

const offsets = [-45, 28, 62, 13, -60, -8];
const nodeStep = 138;
const nodeSize = 64;
const connectorWidth = 6;
const sectionSymbols = ["{ }", "42", "if", "[ ]"];

function TrailConnector({ from, to, complete }: { from: number; to: number; complete: boolean }) {
  const local = useLocalStyles();
  const horizontal = to - from;
  const length = Math.hypot(horizontal, nodeStep);
  const angle = Math.atan2(nodeStep, horizontal) * 180 / Math.PI;
  return (
    <View pointerEvents="none" style={[
      local.connector,
      complete && local.connectorDone,
      {
        width: length,
        marginLeft: (from + to - length) / 2,
        transform: [{ rotate: angle + "deg" }],
      },
    ]} />
  );
}

function TrailNode({ node, state, offset, accent }: {
  node: Extract<CourseNode, { kind: "practice" }>; state: NodeState; offset: number; accent: string;
}) {
  const local = useLocalStyles();
  const { lesson, glyph } = node;
  const status = { current: "Следующий урок", complete: "Пройдено", open: "Доступно", locked: "После предыдущих уроков" }[state];
  const ornament = state === "complete" ? "✓" : glyph;
  const face = (
    <View style={local.node}>
      {state === "current" && <View pointerEvents="none" style={local.currentRing} />}
      <View style={[
        local.token,
        state === "open" && { backgroundColor: accent + "24", borderColor: accent },
        state === "current" && local.tokenCurrent,
        state === "complete" && local.tokenDone,
        state === "locked" && local.tokenLocked,
      ]}>
        {state !== "locked" && <View pointerEvents="none" style={local.tokenHighlight} />}
        <Text accessible={false} style={[
          local.glyph, ornament.length > 3 && local.smallGlyph, state === "locked" && local.glyphLocked,
          state === "current" && local.glyphCurrent,
        ]}>{ornament}</Text>
        {state === "locked" && <View accessible={false} style={local.lock}>
          <View style={local.lockArch} />
          <View style={local.lockBody} />
        </View>}
      </View>
      <Text numberOfLines={2} style={[local.nodeTitle, state === "locked" && local.titleLocked]}>{lesson.title}</Text>
      {state === "current" && <Text style={local.currentLabel}>{status}</Text>}
    </View>
  );
  const label = lesson.title + ", " + status;
  return (
    <View style={[local.nodeLocation, { transform: [{ translateX: offset }] }]}>
      {state === "locked" ? <View accessible accessibilityLabel={label}>{face}</View> : (
        <Link href={{ pathname: "/lesson/[id]", params: { id: lesson.id } }} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={label}
            style={({ pressed }) => pressed && local.nodePressed}>
            {face}
          </Pressable>
        </Link>
      )}
    </View>
  );
}

function AudioTrailNode({ node, offset }: { node: Extract<CourseNode, { kind: "audio" }>; offset: number }) {
  const local = useLocalStyles();
  const { podcast } = node;
  const duration = formatAudioTime(podcast.durationSeconds);
  return (
    <View style={[local.nodeLocation, { transform: [{ translateX: offset }] }]}>
      <Link href={{ pathname: "/audio-lesson/[id]", params: { id: podcast.id } }} asChild>
        <Pressable accessibilityRole="link" accessibilityLabel={`Аудиоурок: ${podcast.title}, ${duration}`}
          style={({ pressed }) => pressed && local.nodePressed}>
          <View style={local.node}>
            <View style={[local.token, local.audioToken]}>
              <View pointerEvents="none" style={local.tokenHighlight} />
              <Text accessible={false} style={local.audioGlyph}>▶</Text>
            </View>
            <Text numberOfLines={3} style={local.nodeTitle}>{podcast.title}</Text>
            <Text style={local.audioLabel}>Аудио · {duration}</Text>
          </View>
        </Pressable>
      </Link>
    </View>
  );
}

function TrailSection({ section, index, completed, nextId, ready }: {
  section: CourseSection; index: number; completed: readonly string[]; nextId?: string; ready: boolean;
}) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { colors } = useTheme();
  const sectionColors = [colors.accent, colors.primary, colors.success, colors.yellow];
  const accent = sectionColors[index % sectionColors.length];
  const practice = section.topics.flatMap(topic => topic.nodes.filter(node => node.kind === "practice"));
  const count = practice.filter(({ lesson }) => completed.includes(lesson.id)).length;
  return (
    <View style={local.section}>
      <View style={[styles.card, local.sectionHeader, { backgroundColor: accent + "1c", borderColor: accent + "60" }]}>
        <View accessible={false} style={[local.sectionMarker, { backgroundColor: accent + "44" }]}>
          <Text style={local.sectionSymbol}>{sectionSymbols[index % sectionSymbols.length]}</Text>
        </View>
        <View style={local.sectionHeading}>
          <Text accessibilityRole="header" style={styles.subtitle}>{section.title}</Text>
          <Text style={styles.muted}>{section.description}</Text>
        </View>
        <Text accessibilityLabel={ready ? "Пройдено " + count + " из " + practice.length : undefined}
          style={local.sectionCount}>{ready ? count + " / " + practice.length : "—"}</Text>
      </View>
      {section.topics.map((topic, topicIndex) => (
        <View key={topic.id}>
          {section.topics.length > 1 && <View style={local.topicHeading}>
            <View style={local.topicLine} />
            <Text accessibilityRole="header" style={local.topicTitle}>{topic.title}</Text>
            <View style={local.topicLine} />
          </View>}
          <View style={local.trail}>
            <View pointerEvents="none" style={local.trackLayer}>
              {topic.nodes.slice(0, -1).map((node, position) => (
                <View key={node.kind === "audio" ? "audio-" + node.podcast.id : node.lesson.id} style={local.trackSlot}>
                  <TrailConnector from={offsets[position % offsets.length]} to={offsets[(position + 1) % offsets.length]}
                    complete={node.kind === "practice" && completed.includes(node.lesson.id)} />
                </View>
              ))}
            </View>
            {topicIndex === 0 && <LessonMascot mood={count === practice.length ? "success" : "ready"} style={local.trailMascot} />}
            {topic.nodes.length > 4 && (
              <Image accessible={false} source={require("../../assets/star.png")}
                resizeMode="contain" style={local.trailStar} />
            )}
            {topic.nodes.map((node, position) => {
              const offset = offsets[position % offsets.length];
              if (node.kind === "audio") return <AudioTrailNode key={"audio-" + node.podcast.id} node={node} offset={offset} />;
              const id = node.lesson.id;
              const state = completed.includes(id) ? "complete" :
                !isLessonUnlocked(id, completed) ? "locked" : id === nextId ? "current" : "open";
              return <TrailNode key={id} node={node} state={state} offset={offset} accent={accent} />;
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

export default function Lessons() {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { completed, activity, error, ready, reload } = useProgress();
  const { course, level } = useLocalSearchParams<{ course?: string; level?: string }>();
  const router = useRouter();
  const active = useActiveCourse();
  const selected = resolveCourseSelection(course, level, active);
  const next = findNextLesson(completed, selected.courseId, selected.level);

  async function changeTrack(courseId: CourseId, levelId: CourseLevel) {
    if (await active.selectCourse(courseId, levelId)) router.setParams({ course: courseId, level: levelId });
  }

  return (
    <Screen>
      <View style={local.map}>
        <View style={local.heading}>
          <Text accessibilityRole="header" style={styles.title}>Уроки</Text>
          <View style={local.streak} accessible accessibilityLabel={"Дней подряд: " + activity.streak}>
            <Image source={require("../../assets/flame.png")} resizeMode="contain" style={local.flame} />
            <Text style={styles.actionLabel}>{activity.streak}</Text>
          </View>
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel="Курс" style={local.courseList}>
          {availableCourses.map(option => (
            <Pressable key={option.id} accessibilityRole="radio" aria-checked={option.id === selected.courseId}
              accessibilityState={{ checked: option.id === selected.courseId }}
              style={[styles.card, local.courseChoice, option.id === selected.courseId && local.courseSelected]}
              disabled={!active.ready || active.saving}
              onPress={() => void changeTrack(option.id, selected.level)}>
              <Text style={local.courseLabel}>{option.title}</Text>
            </Pressable>
          ))}
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel="Уровень" style={local.courseList}>
          {courseLevelIds.map(id => (
            <Pressable key={id} accessibilityRole="radio" aria-checked={id === selected.level}
              accessibilityState={{ checked: id === selected.level }}
              style={[styles.card, local.courseChoice, local.levelChoice, id === selected.level && local.levelSelected]}
              disabled={!active.ready || active.saving}
              onPress={() => void changeTrack(selected.courseId, id)}>
              <Text style={local.courseLabel}>{courseLevels[id]}</Text>
            </Pressable>
          ))}
        </View>
        {active.error && <Text accessibilityRole="alert" style={styles.muted}>{active.error}</Text>}
        {error && (
          <>
            <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>
            <Action label="Повторить загрузку" onPress={reload} />
          </>
        )}
        {!active.ready && <Text style={styles.muted}>Загружаем курс…</Text>}
        {active.ready && getCourseSections(selected.courseId, selected.level).map((section, index) => (
          <TrailSection key={section.title} section={section} index={index} completed={completed} nextId={next?.id} ready={ready} />
        ))}
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => {
  const styles = makeScreenStyles(colors);
  return StyleSheet.create({
    map: { width: "100%", maxWidth: sizes.mobileFrameWidth + spacing.headerGap, alignSelf: "center", gap: spacing.headerGap * 1.25 },
    heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    courseList: { flexDirection: "row", flexWrap: "wrap", gap: spacing.headerGap / 2 },
    courseChoice: { flexGrow: 1, flexBasis: "30%", minHeight: sizes.buttonHeight, justifyContent: "center", paddingVertical: 0,
      paddingHorizontal: spacing.headerGap / 4, borderColor: colors.outline },
    courseLabel: { ...styles.actionLabel, fontSize: 13, textAlign: "center" },
    courseSelected: { backgroundColor: colors.warmSurface, borderColor: colors.primary },
    levelChoice: { flexBasis: "auto" },
    levelSelected: { backgroundColor: colors.surface, borderColor: colors.accent },
    streak: {
      flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 4,
      paddingHorizontal: spacing.headerGap / 2, paddingVertical: 5,
      borderRadius: radii.button, backgroundColor: colors.warmSurface,
    },
    flame: { width: 22, height: 24 },
    section: { gap: spacing.headerGap / 2 },
    sectionHeader: { flexDirection: "row", alignItems: "center", borderRadius: radii.button * 1.5 },
    sectionMarker: {
      width: sizes.featureIcon, height: sizes.featureIcon, borderRadius: radii.featureIcon,
      alignItems: "center", justifyContent: "center",
    },
    sectionSymbol: { ...styles.actionLabel, fontSize: 18 },
    sectionHeading: { flex: 1, gap: 3 },
    sectionCount: {
      ...styles.actionLabel, fontSize: 12, textAlign: "center", backgroundColor: colors.surface,
      borderRadius: radii.featureIcon, paddingHorizontal: spacing.headerGap / 2, paddingVertical: 5,
    },
    topicHeading: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2, marginVertical: spacing.headerGap / 2 },
    topicTitle: { ...styles.actionLabel, flexShrink: 1, textAlign: "center" },
    topicLine: { flex: 1, height: 1, backgroundColor: colors.outline },
    trail: { position: "relative", paddingTop: spacing.headerGap },
    trailMascot: { position: "absolute", top: spacing.headerGap, right: "1%", width: "25%", maxWidth: 90, aspectRatio: 167 / 134 },
    trailStar: { position: "absolute", top: nodeStep * 3 + spacing.headerGap, left: "9%", width: 40, height: 40 },
    trackLayer: { position: "absolute", left: 0, right: 0, top: spacing.headerGap },
    trackSlot: { height: nodeStep },
    connector: {
      position: "absolute", left: "50%", top: (nodeSize + nodeStep - connectorWidth) / 2,
      height: connectorWidth, backgroundColor: colors.track, borderRadius: radii.featureIcon,
    },
    connectorDone: { backgroundColor: colors.accent },
    nodeLocation: { width: 116, minHeight: nodeStep, alignSelf: "center" },
    node: { alignItems: "center", gap: 6 },
    nodePressed: { opacity: 0.72, transform: [{ translateY: 3 }] },
    token: {
      width: nodeSize, height: nodeSize, borderRadius: radii.button * 1.5,
      borderWidth: 1, borderBottomWidth: 8, borderColor: colors.outline, backgroundColor: colors.surface,
      alignItems: "center", justifyContent: "center",
    },
    tokenHighlight: { position: "absolute", top: 5, left: 10, right: 10, height: 7, borderRadius: radii.featureIcon,
      backgroundColor: colors.surface + "69" },
    audioToken: { borderRadius: nodeSize / 2, backgroundColor: colors.accent + "40", borderColor: colors.accent },
    audioGlyph: { color: colors.text, fontSize: 20, fontWeight: "700" },
    audioLabel: { color: colors.text, backgroundColor: colors.accent + "26", borderRadius: radii.featureIcon,
      fontSize: 11, paddingHorizontal: 7, paddingVertical: 2 },
    currentRing: {
      position: "absolute", top: -5, width: nodeSize + 10, height: nodeSize + 10,
      borderRadius: radii.button * 2, borderWidth: 2, borderColor: colors.primary + "70",
    },
    tokenCurrent: { backgroundColor: colors.primary, borderColor: colors.introButton },
    tokenDone: { backgroundColor: colors.successSurface, borderColor: colors.success },
    tokenLocked: { backgroundColor: colors.background },
    glyph: {
      color: colors.text, fontSize: 23, fontWeight: "700",
      fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
    },
    smallGlyph: { fontSize: 17 },
    glyphLocked: { color: colors.textMuted },
    glyphCurrent: { color: colors.onPrimary },
    lock: {
      position: "absolute", bottom: -3, right: -3, width: 19, height: 19,
      alignItems: "center", justifyContent: "center", backgroundColor: colors.track, borderRadius: radii.featureIcon,
    },
    lockArch: { width: 6, height: 6, borderWidth: 1, borderColor: colors.textMuted, borderRadius: 3, marginBottom: -2 },
    lockBody: { width: 9, height: 6, backgroundColor: colors.textMuted, borderRadius: 2 },
    nodeTitle: {
      ...styles.muted, color: colors.text, fontWeight: "700", textAlign: "center", lineHeight: 16,
      backgroundColor: colors.background, borderRadius: radii.featureIcon, paddingHorizontal: 4,
    },
    currentLabel: {
      color: colors.text, backgroundColor: colors.warmSurface, borderRadius: radii.featureIcon,
      fontSize: 10, fontWeight: "700", textAlign: "center", paddingHorizontal: 6, paddingVertical: 3,
    },
    titleLocked: { color: colors.textMuted },
  });
});
