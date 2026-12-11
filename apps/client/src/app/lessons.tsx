import { Link } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { isLessonUnlocked, variableLessons } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { colors, radii, sizes, spacing } from "../theme/tokens";
import { Screen, styles } from "../ui/screen";

type MapNode = { title: string; glyph: string; color: string; id: string; outlined?: boolean };

const rows: readonly (readonly (MapNode | null)[])[] = [
  [
    null,
    { title: "Типы данных", glyph: "☰", color: colors.success, id: "types" },
    { title: "Операторы", glyph: "+ −", color: colors.primary, id: "operators" },
  ],
  [null, null, { title: "Строки", glyph: "</>", color: colors.accent, id: "strings" }],
  [
    { title: "Тернарный оператор", glyph: "?:", color: colors.success, id: "ternary-operator", outlined: true },
    { title: "Условия", glyph: "if", color: colors.primary, id: "conditions" },
    { title: "Логические операторы", glyph: "&&", color: colors.yellow, id: "logical-operators" },
  ],
  [null, { title: "Массивы", glyph: "[·]", color: colors.accent, id: "arrays", outlined: true }, null],
  [null, { title: "Функции", glyph: "ƒ", color: colors.success, id: "functions" }, null],
];

function Tile({ node, completed }: { node: MapNode; completed: boolean }) {
  const tile = (
    <View style={local.tile}>
      <View style={[local.square, { borderColor: node.color, backgroundColor: node.outlined ? colors.background : node.color }]}>
        <Text style={[local.glyph, { color: node.outlined ? node.color : colors.surface }]}>{node.glyph}</Text>
        {completed && <Text accessible={false} style={local.check}>✓</Text>}
      </View>
      <Text style={local.label}>{node.title}</Text>
    </View>
  );
  return (
    <Link href={{ pathname: "/lesson/[id]", params: { id: node.id } }} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={node.title + (completed ? ", пройден" : "")}>{tile}</Pressable>
    </Link>
  );
}

function VariablesPath({ completed, ready }: { completed: readonly string[]; ready: boolean }) {
  const done = variableLessons.filter(lesson => completed.includes(lesson.id)).length;
  const next = variableLessons.find(lesson => !completed.includes(lesson.id))?.id;
  return (
    <View style={local.module}>
      <View style={[styles.card, local.moduleHeader]}>
        <View style={local.moduleHeading}>
          <Text accessibilityRole="header" style={styles.subtitle}>Переменные</Text>
          <Text style={styles.muted}>От первого let до работы со счётом</Text>
          <Text style={styles.muted}>{ready ? `${done} из ${variableLessons.length} пройдено` : `${variableLessons.length} уроков`}</Text>
        </View>
        <Image source={require("../../assets/lesson-mascot.png")} resizeMode="contain" style={local.moduleMascot} />
      </View>
      <View style={local.moduleTrack}>
        <View style={local.moduleLine} />
        {variableLessons.map((lesson, index) => {
          const complete = completed.includes(lesson.id);
          const unlocked = isLessonUnlocked(lesson.id, completed);
          const current = unlocked && !complete && next === lesson.id;
          const label = complete ? "Пройдено" : current ? "Следующий урок" : !ready ? "Ожидает загрузки" : "После предыдущего урока";
          const content = (
            <>
              <View style={[local.station, complete && local.stationDone, current && local.stationCurrent]}>
                <Text accessible={false} style={[local.stationNumber, !unlocked && styles.muted]}>{complete ? "✓" : index + 1}</Text>
              </View>
              <View style={[local.stationLabel, current && local.stationLabelCurrent]}>
                <Text style={styles.actionLabel}>{lesson.title}</Text>
                <Text style={styles.muted}>{label}</Text>
              </View>
            </>
          );
          return (
            <View key={lesson.id} style={[local.stationRow, index % 2 === 1 && local.stationOffset]}>
              {unlocked ? (
                <Link href={{ pathname: "/lesson/[id]", params: { id: lesson.id } }} asChild>
                  <Pressable accessibilityRole="link" accessibilityLabel={lesson.title + ", " + label}
                    style={({ pressed }) => pressed && styles.dimmed}>
                    <View style={local.stationButton}>{content}</View>
                  </Pressable>
                </Link>
              ) : <View style={local.stationButton} accessible accessibilityLabel={lesson.title + ", " + label}>{content}</View>}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function Lessons() {
  const { completed, activity, error, ready } = useProgress();

  return (
    <Screen>
      <View style={local.map}>
        <View style={local.header}>
          <Text accessibilityRole="header" style={styles.title}>Уроки</Text>
          <View style={local.streak}>
            <Image source={require("../../assets/flame.png")} resizeMode="contain" style={local.streakIcon} />
            <Text style={styles.subtitle}>{activity.streak}</Text>
          </View>
        </View>
        {error && <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>}
        <VariablesPath completed={completed} ready={ready} />
        <Text accessibilityRole="header" style={styles.subtitle}>Другие темы</Text>
        <View style={local.path}>
          <View style={[local.horizontal, local.firstLine]} />
          <View style={[local.horizontal, local.thirdLine]} />
          <View style={[local.vertical, local.rightLine]} />
          <View style={[local.vertical, local.middleLine]} />
          {rows.map((row, index) => (
            <View key={row.find(Boolean)?.title} style={local.row}>
              {row.map((node, column) => (
                <View key={column} style={local.slot}>
                  {node && <Tile node={node} completed={completed.includes(node.id)} />}
                </View>
              ))}
              {index === 1 && <View style={local.mascot}>
                <Image source={require("../../assets/lesson-mascot.png")} resizeMode="contain" style={local.mascotImage} />
                <Text style={local.intro}>Так держать!</Text>
              </View>}
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const rowHeight = 142;
const tileSize = 73;

const local = StyleSheet.create({
  map: { width: "100%", maxWidth: sizes.mobileFrameWidth - 66, alignSelf: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  streak: { flexDirection: "row", alignItems: "center", gap: 8 },
  streakIcon: { width: 26, height: 30 },
  intro: { color: colors.text, fontSize: 12, lineHeight: 17, marginTop: 4 },
  path: { marginTop: spacing.headerGap * 1.5 },
  row: { height: rowHeight, flexDirection: "row", justifyContent: "space-between" },
  slot: { width: tileSize },
  tile: { alignItems: "center", gap: 6 },
  square: { width: tileSize, height: tileSize, borderRadius: radii.button, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  glyph: { fontSize: 25, fontFamily: "monospace", fontWeight: "700" },
  check: { position: "absolute", bottom: 1, right: 4, color: colors.surface, backgroundColor: colors.success, borderRadius: 5, paddingHorizontal: 2, fontSize: 13 },
  label: { color: colors.text, fontSize: 10, textAlign: "center" },
  horizontal: { position: "absolute", height: 2, left: tileSize / 2, right: tileSize / 2, backgroundColor: colors.border },
  firstLine: { top: tileSize / 2, left: "50%" },
  thirdLine: { top: rowHeight * 2 + tileSize / 2 },
  vertical: { position: "absolute", width: 2, backgroundColor: colors.border },
  rightLine: { right: tileSize / 2, top: tileSize / 2, height: rowHeight * 2 },
  middleLine: { left: "50%", top: rowHeight * 2 + tileSize / 2, height: rowHeight * 2 },
  mascot: { position: "absolute", left: "12%", top: -12, alignItems: "center" },
  mascotImage: { width: 114, height: 99 },
  module: { marginTop: spacing.headerGap, marginBottom: spacing.headerGap * 1.5 },
  moduleHeader: { flexDirection: "row", alignItems: "center", backgroundColor: colors.warmSurface },
  moduleHeading: { flex: 1, gap: 4 },
  moduleMascot: { width: 68, height: 64 },
  moduleTrack: { gap: spacing.headerGap / 2, paddingVertical: spacing.headerGap },
  moduleLine: {
    position: "absolute", top: spacing.headerGap * 2, bottom: spacing.headerGap * 2,
    left: sizes.buttonHeight / 2, width: 2, backgroundColor: colors.outline,
  },
  stationRow: { minHeight: 62 },
  stationOffset: { paddingLeft: spacing.headerGap * 0.75 },
  stationButton: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2, minHeight: 62 },
  station: {
    width: sizes.buttonHeight, height: sizes.buttonHeight, borderRadius: sizes.buttonHeight / 2,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.background,
    borderWidth: 2, borderColor: colors.outline,
  },
  stationDone: { backgroundColor: colors.successSurface, borderColor: colors.success },
  stationCurrent: { backgroundColor: colors.primary, borderColor: colors.brand },
  stationNumber: { color: colors.text, fontSize: 18, fontWeight: "700" },
  stationLabel: { flex: 1, padding: 8, gap: 2, borderRadius: radii.button },
  stationLabelCurrent: { backgroundColor: colors.warmSurface },
});
