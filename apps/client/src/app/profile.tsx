import { Link } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { lessons, lessonXp } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { colors, radii, sizes, spacing } from "../theme/tokens";
import { Screen, styles } from "../ui/screen";

function ProgressBar({ value }: { value: number }) {
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }} style={local.track}>
      <View style={[local.fill, { width: `${value * 100}%` }]} />
    </View>
  );
}

export default function Profile() {
  const { completed, xp, ready, error } = useProgress();
  const totalXp = lessons.length * lessonXp;
  const ratio = ready ? completed.length / lessons.length : 0;

  return (
    <Screen>
      <View style={local.profile}>
        <Text accessibilityRole="header" style={styles.title}>Профиль</Text>
        <Text style={local.caption}>Твой прогресс в JavaScript</Text>
        <View style={local.identity}>
          <View style={local.avatarSlot}>
            <Image source={require("../../assets/avatar.png")} resizeMode="contain" style={local.avatar} />
          </View>
          <View>
            <Text style={local.name}>Buildly User</Text>
            <Text style={local.accent}>Новичок</Text>
          </View>
        </View>
        <View style={[styles.card, local.level]}>
          <View style={local.badge}><Text style={local.badgeValue}>1</Text></View>
          <View style={local.fillSpace}>
            <Text style={local.name}>Уровень <Text style={local.accent}>1</Text></Text>
            <ProgressBar value={ratio} />
            <Text style={local.caption}>{error ?? (ready ? `${xp} XP / ${totalXp} XP` : "Загрузка…")}</Text>
          </View>
        </View>
        <View style={local.stats}>
          <View style={[styles.card, local.stat]}>
            <Image source={require("../../assets/flame.png")} resizeMode="contain" style={local.statIcon} />
            <Text style={local.statValue}>{ready ? xp : "—"}</Text>
            <Text style={local.statLabel}>набранные XP</Text>
          </View>
          <View style={[styles.card, local.stat]}>
            <Image source={require("../../assets/trophy.png")} resizeMode="contain" style={local.statIcon} />
            <Text style={local.statValue}>{ready ? `${Math.round(ratio * 100)}%` : "—"}</Text>
            <Text style={local.statLabel}>курса пройдено</Text>
          </View>
          <View style={[styles.card, local.stat]}>
            <Image source={require("../../assets/lessons.png")} resizeMode="contain" style={local.statIcon} />
            <Text style={local.statValue}>{ready ? completed.length : "—"}</Text>
            <Text style={local.statLabel}>уроков пройдено</Text>
          </View>
        </View>
        <Link href="/lessons" asChild>
          <Pressable accessibilityRole="link" style={styles.card}>
            <Text style={local.name}>План обучения</Text>
            <View style={local.level}>
              <Image source={require("../../assets/javascript.png")} style={local.statIcon} />
              <View style={local.fillSpace}><Text style={local.caption}>Язык программирования</Text><Text>JavaScript</Text></View>
              <Text style={local.caption}>→</Text>
            </View>
          </Pressable>
        </Link>
        <View style={styles.card}>
          <Text style={local.name}>Текущая цель</Text>
          <View style={local.level}>
            <Image source={require("../../assets/target.png")} style={local.statIcon} />
            <View style={local.fillSpace}>
              <Text style={local.caption}>Пройти {lessons.length} уроков</Text>
              <ProgressBar value={ratio} />
            </View>
          </View>
        </View>
        <View style={[styles.card, local.encouragement]}>
          <Image source={require("../../assets/star.png")} resizeMode="contain" style={local.star} />
          <View style={local.fillSpace}>
            <Text style={local.name}>Продолжай учиться каждый день!</Text>
            <Text style={local.caption}>Ты на отличном пути!</Text>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const local = StyleSheet.create({
  profile: { width: "100%", maxWidth: sizes.mobileFrameWidth - 66, alignSelf: "center", gap: spacing.headerGap },
  caption: { color: colors.textMuted, fontSize: 11 },
  identity: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap },
  avatarSlot: { width: 75, height: 75, borderRadius: radii.button, backgroundColor: colors.warmSurface, alignItems: "center", justifyContent: "center" },
  avatar: { width: 52, height: 64 },
  name: { color: colors.text, fontWeight: "700", fontSize: 14 },
  accent: { color: colors.accent, fontSize: 13 },
  level: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: { width: 40, height: 44, borderRadius: radii.button, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  badgeValue: { color: colors.surface, fontSize: 21, fontWeight: "700" },
  fillSpace: { flex: 1, gap: 5 },
  track: { height: 5, borderRadius: 4, backgroundColor: colors.track, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4, backgroundColor: colors.accent },
  stats: { flexDirection: "row", gap: 8 },
  stat: { flex: 1, paddingHorizontal: 4, alignItems: "center" },
  statIcon: { width: 24, height: 24 },
  statValue: { color: colors.text, fontSize: 18, fontWeight: "700" },
  statLabel: { color: colors.text, fontSize: 10, textAlign: "center" },
  encouragement: { backgroundColor: colors.warmSurface, flexDirection: "row", alignItems: "center" },
  star: { width: 42, height: 43 },
});
