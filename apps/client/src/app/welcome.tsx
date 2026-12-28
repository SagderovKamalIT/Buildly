import { Link, useRouter } from "expo-router";
import { Image, StyleSheet, Text, View } from "react-native";

import { emailSignInAvailable } from "../auth/client";
import { beginCourseSelection } from "../learning/course-entry";
import { useProgress } from "../learning/progress";
import { radii, sizes, spacing, typography } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, Screen, useScreenStyles } from "../ui/screen";

const features = [
  ["Короткие задания", "Решай небольшие задачи за 3–5 минут", require("../../assets/target.png")],
  ["Ежедневный прогресс", "Выстраивай привычку учиться каждый день", require("../../assets/flame.png")],
  ["Прокачивай навыки", "Повышай уровень и открывай новое", require("../../assets/trophy.png")],
] as const;

export default function Welcome() {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { completed } = useProgress();
  const router = useRouter();

  function start() {
    if (!emailSignInAvailable && completed.length) {
      router.replace("/lessons");
    } else {
      beginCourseSelection();
      router.push("/onboarding");
    }
  }
  return (
    <Screen menu={false}>
      <View style={local.column}>
        <Text accessibilityRole="header" style={local.brand}>Buildly</Text>
        <Text style={local.tagline}>Программируй каждый день.{"\n"}Становись лучше шаг за шагом.</Text>
        <Image source={require("../../assets/welcome.png")} resizeMode="contain"
          accessibilityIgnoresInvertColors accessible accessibilityLabel="Персонаж Buildly за ноутбуком" style={local.illustration} />
        {features.map(([title, detail, icon]) => (
          <View key={title} style={local.feature}>
            <View style={local.iconBox}>
              {icon && <Image source={icon} resizeMode="contain" style={local.icon} />}
            </View>
            <View style={local.featureCopy}>
              <Text style={local.featureTitle}>{title}</Text>
              <Text style={local.featureDetail}>{detail}</Text>
            </View>
          </View>
        ))}
        <View style={local.actions}>
          <View>
            <Action label="Начать" onPress={start} />
            <View pointerEvents="none" style={local.arrowSlot}>
              <Image source={require("../../assets/arrow.png")} resizeMode="contain" style={local.arrow} />
            </View>
          </View>
        </View>
        {emailSignInAvailable && (
          <Link href={{ pathname: "/sign-in", params: { from: "welcome" } }} style={[styles.link, styles.body]}>
            Уже есть аккаунт? Войти
          </Link>
        )}
        <Text style={[styles.muted, local.tagline]}>{emailSignInAvailable
          ? "Войди, чтобы сохранять прогресс в аккаунте."
          : "Прогресс сохраняется на этом устройстве."}</Text>
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  column: { width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center", gap: spacing.headerGap },
  brand: { ...typography.brand, color: colors.brand, textAlign: "center" },
  tagline: { textAlign: "center", color: colors.text },
  illustration: { width: "100%", aspectRatio: sizes.mobileFrameWidth / 268 },
  feature: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 8, gap: spacing.headerGap },
  iconBox: { width: sizes.featureIcon, height: sizes.featureIcon, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, borderRadius: radii.featureIcon },
  icon: { width: 25, height: 25 },
  featureCopy: { flex: 1, gap: 5 },
  featureTitle: { ...typography.featureTitle, color: colors.text },
  featureDetail: { ...typography.featureDescription, color: colors.textMuted },
  actions: { marginTop: spacing.headerGap, gap: spacing.headerGap / 2 },
  arrowSlot: { position: "absolute", right: spacing.headerGap, top: 9 },
  arrow: { width: 28, height: 28 },
}));
