import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { authRequest, emailSignInAvailable } from "../auth/client";
import type { Account } from "../auth/client";
import { sizes, spacing } from "../theme/tokens";
import { themedStyles, useTheme } from "../theme/theme";

const introDurationMs = 2000;

export default function Intro() {
  const [attempt, setAttempt] = useState(0);
  return <Splash key={attempt} onRetry={() => setAttempt(value => value + 1)} />;
}

function Splash({ onRetry }: { onRetry: () => void }) {
  const local = useLocalStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    const started = Date.now();
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 8_000);
    let transition: ReturnType<typeof setTimeout>;
    const check = emailSignInAvailable
      ? authRequest<{ user: Account | null }>("me", undefined, controller.signal)
      : Promise.resolve({ user: null });
    const afterSplash = (action: () => void) => {
      if (active) transition = setTimeout(action, Math.max(0, introDurationMs - (Date.now() - started)));
    };
    void check.then(
      ({ user }) => afterSplash(() => router.replace(user ? "/lessons" : "/welcome")),
      () => afterSplash(() => setFailed(true)),
    ).finally(() => clearTimeout(deadline));
    return () => { active = false; controller.abort(); clearTimeout(transition); clearTimeout(deadline); };
  }, [router]));

  return (
    <LinearGradient colors={[colors.introTop, colors.introBottom]} style={local.screen}>
      <SafeAreaView style={local.screen}>
        <ScrollView contentContainerStyle={local.scroll}>
          <View style={local.content}>
            <View>
              <Text accessibilityRole="header" style={local.title}>Buildly</Text>
              <Text style={local.subtitle}>Программируй каждый день.{"\n"}Становись лучше шаг за шагом.</Text>
            </View>
            <View style={local.art} accessible accessibilityLabel="Персонаж Buildly">
              <View style={local.glow} />
              <Image source={require("../../assets/intro-code.svg")} contentFit="contain" style={local.code} />
              <Image source={require("../../assets/intro-braces.svg")} contentFit="contain" style={local.braces} />
              <Image source={require("../../assets/intro-sparkles.png")} contentFit="contain" style={local.sparkles} />
              <Image source={require("../../assets/intro-sparkles-purple.png")} contentFit="contain" style={local.purple} />
              <Image source={require("../../assets/intro-mascot.svg")} contentFit="contain" style={local.mascot} />
              <Image source={require("../../assets/intro-shadow.svg")} contentFit="contain" style={local.shadow} />
            </View>
            <View style={local.start} accessibilityLiveRegion="polite">
              {failed ? (
                <>
                  <Text accessibilityRole="alert" style={local.startLabel}>Не удалось проверить вход</Text>
                  <Pressable accessibilityRole="button" style={local.retry} onPress={onRetry}>
                    <Text style={local.startLabel}>Повторить</Text>
                  </Pressable>
                  <Link href="/welcome" replace style={local.startLabel}>К приветствию</Link>
                </>
              ) : (
                <>
                  <ActivityIndicator color={colors.surface} />
                  <Text style={local.startLabel}>Загружаем Buildly…</Text>
                </>
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  content: { width: "100%", maxWidth: sizes.mobileFrameWidth, padding: spacing.screenInset, alignItems: "center", gap: 30 },
  title: { color: colors.onPrimary, fontSize: 78, lineHeight: 92, fontWeight: "700", textAlign: "center" },
  subtitle: { color: colors.onPrimary, fontSize: 14, lineHeight: 23, textAlign: "center" },
  art: { width: "100%", height: 310, alignItems: "center", justifyContent: "center" },
  glow: { width: 185, height: 185, borderRadius: 100, backgroundColor: colors.yellow, boxShadow: "0 0 52px 25px #ffcf38" },
  mascot: { position: "absolute", width: 162, height: 200 },
  code: { position: "absolute", width: 66, height: 66, left: 0, top: 88, transform: [{ rotate: "-15deg" }] },
  braces: { position: "absolute", width: 61, height: 61, right: 0, top: 35, transform: [{ rotate: "16deg" }] },
  sparkles: { position: "absolute", width: 48, height: 48, left: 42, top: 4 },
  purple: { position: "absolute", width: 43, height: 43, right: 0, top: 130 },
  shadow: { position: "absolute", width: 132, height: 19, bottom: 10 },
  start: { alignItems: "center", gap: 8 },
  startLabel: { color: colors.onPrimary, fontSize: 14, fontWeight: "700" },
  retry: { minHeight: 44, paddingHorizontal: spacing.headerGap, borderRadius: 12, backgroundColor: colors.introButton, justifyContent: "center" },
}));
