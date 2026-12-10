import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, sizes, spacing } from "../theme/tokens";

const introDurationMs = 2000;

export default function Intro() {
  const router = useRouter();

  useFocusEffect(useCallback(() => {
    const timer = setTimeout(() => router.replace("/welcome"), introDurationMs);
    return () => clearTimeout(timer);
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
            <Link href="/welcome" replace asChild>
              <Pressable accessibilityRole="link" style={local.start}>
                <Text style={local.startLabel}>Начни свой путь</Text>
                <View style={local.circle}>
                  <Image source={require("../../assets/intro-down.png")} contentFit="contain" style={local.down} />
                </View>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  content: { width: "100%", maxWidth: sizes.mobileFrameWidth, padding: spacing.screenInset, alignItems: "center", gap: 30 },
  title: { color: colors.surface, fontSize: 78, lineHeight: 92, fontWeight: "700", textAlign: "center" },
  subtitle: { color: colors.surface, fontSize: 14, lineHeight: 23, textAlign: "center" },
  art: { width: "100%", height: 310, alignItems: "center", justifyContent: "center" },
  glow: { width: 185, height: 185, borderRadius: 100, backgroundColor: colors.yellow, boxShadow: "0 0 52px 25px #ffcf38" },
  mascot: { position: "absolute", width: 162, height: 200 },
  code: { position: "absolute", width: 66, height: 66, left: 0, top: 88, transform: [{ rotate: "-15deg" }] },
  braces: { position: "absolute", width: 61, height: 61, right: 0, top: 35, transform: [{ rotate: "16deg" }] },
  sparkles: { position: "absolute", width: 48, height: 48, left: 42, top: 4 },
  purple: { position: "absolute", width: 43, height: 43, right: 0, top: 130 },
  shadow: { position: "absolute", width: 132, height: 19, bottom: 10 },
  start: { alignItems: "center", gap: 8 },
  startLabel: { color: colors.surface, fontSize: 14, fontWeight: "700" },
  circle: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.introButton, alignItems: "center", justifyContent: "center" },
  down: { width: 34, height: 34 },
});
