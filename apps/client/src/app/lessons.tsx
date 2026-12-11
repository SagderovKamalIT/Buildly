import { Link } from "expo-router";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { courseSections } from "../learning/course-path";
import type { CourseSection, CourseTopic } from "../learning/course-path";
import { LessonMascot } from "../learning/lesson-mascot";
import { findNextLesson, isLessonUnlocked, lessons } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { colors, radii, sizes, spacing } from "../theme/tokens";
import { Action, ActionLink, Screen, styles } from "../ui/screen";

type NodeState = "current" | "complete" | "open" | "locked";

const offsets = [-40, -70, -15, 58, 25];
const nodeStep = 128;
const nodeSize = 64;
const connectorWidth = 6;
const sectionColors = [colors.accent, colors.primary, colors.success, colors.yellow];
const sectionSymbols = ["{ }", "42", "if", "[ ]"];

function TrailConnector({ from, to, complete }: { from: number; to: number; complete: boolean }) {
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
  node: CourseTopic["nodes"][number]; state: NodeState; offset: number; accent: string;
}) {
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
        <Text accessible={false} style={[
          local.glyph, ornament.length > 3 && local.smallGlyph, state === "locked" && local.glyphLocked,
        ]}>{ornament}</Text>
        {state === "locked" && <View accessible={false} style={local.lock}>
          <View style={local.lockArch} />
          <View style={local.lockBody} />
        </View>}
      </View>
      <Text style={[local.nodeTitle, state === "locked" && local.titleLocked]}>{lesson.title}</Text>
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

function TrailSection({ section, index, completed, nextId, ready }: {
  section: CourseSection; index: number; completed: readonly string[]; nextId?: string; ready: boolean;
}) {
  const accent = sectionColors[index % sectionColors.length];
  const nodes = section.topics.flatMap(topic => topic.nodes);
  const count = nodes.filter(({ lesson }) => completed.includes(lesson.id)).length;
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
        <Text accessibilityLabel={ready ? "Пройдено " + count + " из " + nodes.length : undefined}
          style={local.sectionCount}>{ready ? count + " / " + nodes.length : "—"}</Text>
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
              {topic.nodes.slice(0, -1).map(({ lesson }, position) => (
                <View key={lesson.id} style={local.trackSlot}>
                  <TrailConnector from={offsets[position % offsets.length]} to={offsets[(position + 1) % offsets.length]}
                    complete={completed.includes(lesson.id)} />
                </View>
              ))}
            </View>
            {topicIndex === 0 && <LessonMascot mood={count === nodes.length ? "success" : "ready"} style={local.trailMascot} />}
            {topic.nodes.length > 3 && (
              <Image accessible={false} source={require("../../assets/star.png")}
                resizeMode="contain" style={local.trailStar} />
            )}
            {topic.nodes.map((node, position) => {
              const id = node.lesson.id;
              const state = completed.includes(id) ? "complete" :
                !isLessonUnlocked(id, completed) ? "locked" : id === nextId ? "current" : "open";
              return <TrailNode key={id} node={node} state={state} offset={offsets[position % offsets.length]} accent={accent} />;
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

export default function Lessons() {
  const { completed, activity, error, ready, reload } = useProgress();
  const next = findNextLesson(completed);
  const count = lessons.filter(lesson => completed.includes(lesson.id)).length;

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
        <View style={[styles.card, local.hero]}>
          <View style={local.heroRow}>
            <View style={local.heroCopy}>
              <View style={local.courseTitle}>
                <Image accessible={false} source={require("../../assets/javascript.png")}
                  resizeMode="contain" style={local.courseIcon} />
                <Text accessibilityRole="header" style={local.heroTitle}>JavaScript</Text>
              </View>
              <Text style={styles.body}>{ready ? count + " из " + lessons.length + " уроков пройдено" : "Курс для начинающих"}</Text>
              <View accessibilityRole="progressbar" accessibilityLabel="Прогресс курса"
                accessibilityValue={{ min: 0, max: lessons.length, now: count }} aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={count}
                style={local.heroTrack}>
                <View style={[local.heroFill, { width: (count / lessons.length * 100) + "%" }]} />
              </View>
            </View>
            <Image accessible={false} source={require("../../assets/lesson-mascot.png")}
              resizeMode="contain" style={local.heroMascot} />
          </View>
          {ready && (next ? (
            <ActionLink href={{ pathname: "/lesson/[id]", params: { id: next.id } }}
              label={count ? "Продолжить" : "Начать обучение"} />
          ) : <ActionLink href="/profile" label="Посмотреть прогресс" />)}
        </View>
        {error && (
          <>
            <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>
            <Action label="Повторить загрузку" onPress={reload} />
          </>
        )}
        {courseSections.map((section, index) => (
          <TrailSection key={section.title} section={section} index={index} completed={completed} nextId={next?.id} ready={ready} />
        ))}
      </View>
    </Screen>
  );
}

const local = StyleSheet.create({
  map: { width: "100%", maxWidth: sizes.mobileFrameWidth + spacing.headerGap, alignSelf: "center", gap: spacing.headerGap * 1.25 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  streak: {
    flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 4,
    paddingHorizontal: spacing.headerGap / 2, paddingVertical: 5,
    borderRadius: radii.button, backgroundColor: colors.warmSurface,
  },
  flame: { width: 22, height: 24 },
  hero: {
    backgroundColor: colors.warmSurface, borderColor: colors.primary + "45",
    borderRadius: radii.button * 2, gap: spacing.headerGap,
  },
  heroRow: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2 },
  heroCopy: { flex: 1, gap: spacing.headerGap / 2 },
  courseTitle: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2, flexWrap: "wrap" },
  courseIcon: { width: 26, height: 26 },
  heroTitle: { ...styles.title, fontSize: 24 },
  heroMascot: { width: "28%", maxWidth: 105, aspectRatio: 1.15 },
  heroTrack: { height: 7, borderRadius: radii.featureIcon, overflow: "hidden", backgroundColor: colors.primary + "30" },
  heroFill: { height: "100%", backgroundColor: colors.accent, borderRadius: radii.featureIcon },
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
  trailMascot: { position: "absolute", top: spacing.headerGap * 2, right: "3%", width: "25%", maxWidth: 90, aspectRatio: 167 / 134 },
  trailStar: { position: "absolute", top: nodeStep * 3 + spacing.headerGap * 2, left: "14%", width: 40, height: 40 },
  trackLayer: { position: "absolute", left: 0, right: 0, top: spacing.headerGap },
  trackSlot: { height: nodeStep },
  connector: {
    position: "absolute", left: "50%", top: (nodeSize + nodeStep - connectorWidth) / 2,
    height: connectorWidth, backgroundColor: colors.track, borderRadius: radii.featureIcon,
  },
  connectorDone: { backgroundColor: colors.accent },
  nodeLocation: { width: 106, minHeight: nodeStep, alignSelf: "center" },
  node: { alignItems: "center", gap: 6 },
  nodePressed: { opacity: 0.72, transform: [{ translateY: 3 }] },
  token: {
    width: nodeSize, height: nodeSize, borderRadius: radii.button * 1.5,
    borderWidth: 1, borderBottomWidth: 7, borderColor: colors.outline, backgroundColor: colors.surface,
    alignItems: "center", justifyContent: "center",
  },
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
