import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { useProgress } from "../learning/progress";
import { radii, spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Screen, useScreenStyles } from "../ui/screen";

type Badge = { title: string; caption: string; value: number; target: number; layers: readonly [number, number]; icon?: number };
const hiddenLayers = [require("../../assets/badge-layer-16.svg"), require("../../assets/badge-layer-17.svg")] as const;
const hiddenIcon = require("../../assets/badge-lock.png");

function BadgeCard({ badge }: { badge: Badge }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const earned = badge.value >= badge.target;
  return (
    <View style={[styles.card, local.badgeCard]} accessible accessibilityLabel={`${badge.title}, ${earned ? "получено" : badge.caption}`}>
      <View style={local.emblem}>
        <Image source={badge.layers[0]} contentFit="contain" style={StyleSheet.absoluteFill} />
        <Image source={badge.layers[1]} contentFit="contain" style={local.inner} />
        {badge.icon ? <Image source={badge.icon} contentFit="contain" style={local.symbol} /> : <Text style={local.badgeNumber}>1</Text>}
      </View>
      <Text style={local.label}>{badge.title}</Text>
      <Text style={local.detail}>{badge.caption}</Text>
      {earned
        ? <Image source={require("../../assets/result-check.png")} contentFit="contain" style={local.check} />
        : <View style={local.track}><View style={[local.fill, { width: `${Math.min(100, badge.value / badge.target * 100)}%` }]} /></View>}
    </View>
  );
}

export default function Achievements() {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { completed, activity, error, ready } = useProgress();
  const total = completed.length;
  const badges: Badge[] = [
    { title: "Постоянство", caption: "1 день подряд", value: Number(activity.hasActivity), target: 1,
      layers: [require("../../assets/badge-layer-4.svg"), require("../../assets/badge-layer-5.svg")] },
    { title: "Первые шаги", caption: "Пройди 3 урока", value: total, target: 3, icon: require("../../assets/badge-code.png"),
      layers: [require("../../assets/badge-layer-6.svg"), require("../../assets/badge-layer-7.svg")] },
    { title: "Студент", caption: "Начни свой путь в обучении", value: total, target: 1, icon: require("../../assets/badge-cap.png"),
      layers: [require("../../assets/badge-layer-8.svg"), require("../../assets/badge-layer-9.svg")] },
    { title: "Знаток", caption: `${total} / 100 уроков`, value: total, target: 100, icon: require("../../assets/badge-star.png"),
      layers: [require("../../assets/badge-layer-10.svg"), require("../../assets/badge-layer-11.svg")] },
    { title: "Скорость", caption: "Реши 10 уроков за неделю", value: activity.weekTotal, target: 10, icon: require("../../assets/badge-speed.png"),
      layers: [require("../../assets/badge-layer-12.svg"), require("../../assets/badge-layer-13.svg")] },
    { title: "Кодер", caption: "Напиши 100 строк кода", value: 0, target: 100, icon: require("../../assets/badge-program.png"),
      layers: [require("../../assets/badge-layer-14.svg"), require("../../assets/badge-layer-15.svg")] },
  ];
  const hidden = [
    { title: "Мастер кода", target: 150 }, { title: "Эксперт", target: 200 }, { title: "Легенда", target: 365 },
  ];
  const stats = [
    { label: "дней подряд", value: activity.streak, icon: require("../../assets/flame.png") },
    { label: "достижений", value: badges.filter(badge => badge.value >= badge.target).length, icon: require("../../assets/stats-trophy.png") },
    { label: "уроков пройдено", value: total, icon: require("../../assets/stats-lessons.png") },
  ];

  return (
    <Screen>
      <View style={local.content}>
        <View style={local.header}>
          <Text accessibilityRole="header" style={styles.title}>Достижения</Text>
          <View style={local.streak}>
            <Image source={require("../../assets/flame.png")} contentFit="contain" style={local.statIcon} />
            <Text style={local.statValue}>{ready ? activity.streak : "—"}</Text>
          </View>
        </View>
        <Text style={styles.muted}>Твои усилия на пути к мастерству</Text>
        {error && <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>}
        <View style={local.grid}>
          {stats.map(stat => <View key={stat.label} style={[styles.card, local.stat]}>
            <Image source={stat.icon} contentFit="contain" style={local.statIcon} />
            <Text style={local.statValue}>{ready ? stat.value : "—"}</Text>
            <Text style={local.label}>{stat.label}</Text>
          </View>)}
        </View>
        <Text style={local.section}>Мои достижения</Text>
        <View style={local.grid}>{badges.map(badge => <BadgeCard key={badge.title} badge={badge} />)}</View>
        <Text style={local.section}>Скрытые достижения</Text>
        <View style={local.grid}>
          {hidden.map(badge => <BadgeCard key={badge.title} badge={{ ...badge, caption: `Пройди ${badge.target} уроков`, value: total, layers: hiddenLayers, icon: hiddenIcon }} />)}
        </View>
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  content: { width: "100%", maxWidth: 336, alignSelf: "center", gap: spacing.headerGap },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" },
  streak: { flexDirection: "row", alignItems: "center", gap: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 16 },
  stat: { width: "28%", minHeight: 92, alignItems: "center", justifyContent: "center", padding: 8, gap: 5 },
  statIcon: { width: 23, height: 23 },
  statValue: { color: colors.text, fontSize: 20, fontWeight: "700" },
  section: { color: colors.text, fontSize: 13, fontWeight: "700", marginTop: 10 },
  badgeCard: { width: "31%", minHeight: 124, padding: 8, alignItems: "center", gap: 5 },
  emblem: { width: 52, height: 56, alignItems: "center", justifyContent: "center" },
  inner: { position: "absolute", width: 47, height: 51 },
  symbol: { width: 25, height: 25 },
  badgeNumber: { color: colors.codeText, fontSize: 23, fontWeight: "700" },
  label: { color: colors.text, fontSize: 10, textAlign: "center" },
  detail: { color: colors.textMuted, fontSize: 9, textAlign: "center" },
  check: { width: 12, height: 12 },
  track: { width: "65%", height: 5, borderRadius: radii.button, backgroundColor: colors.track, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primary },
}));
