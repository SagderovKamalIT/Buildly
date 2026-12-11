import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";

type Mood = "ready" | "hint" | "retry" | "success" | "review";

const exerciseArt = require("../../assets/exercise-mascot.svg");
const art = {
  ready: exerciseArt,
  hint: exerciseArt,
  retry: exerciseArt,
  success: require("../../assets/success-mascot.svg"),
  review: require("../../assets/result-mascot.svg"),
} as const;

const movements = {
  ready: { height: -8, scale: 1.04, tilt: "-4deg" },
  hint: { height: -4, scale: 1.03, tilt: "7deg" },
  retry: { height: 0, scale: 0.96, tilt: "-7deg" },
  success: { height: -18, scale: 1.12, tilt: "6deg" },
  review: { height: -6, scale: 1.04, tilt: "4deg" },
} as const;

export function LessonMascot({ mood, style, onHint }: { mood: Mood; style: StyleProp<ViewStyle>; onHint?: () => void }) {
  const [motion, setMotion] = useState(false);
  const [replay, setReplay] = useState(0);
  const [phase] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (Platform.OS === "web" && typeof window !== "undefined" && typeof window.matchMedia === "function") {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      const update = () => setMotion(!media.matches);
      media.addEventListener("change", update);
      queueMicrotask(update);
      return () => media.removeEventListener("change", update);
    }
    let active = true;
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", reduced => setMotion(!reduced));
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => { if (active) setMotion(!reduced); }).catch(() => undefined);
    return () => { active = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    phase.setValue(0);
    if (!motion) return;
    const animation = Animated.sequence([
      Animated.timing(phase, { toValue: 1, duration: 190, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== "web" }),
      Animated.timing(phase, { toValue: 0, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== "web" }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [mood, motion, phase, replay]);

  const movement = movements[mood];
  return (
    <Pressable style={style} disabled={!onHint && !motion}
      accessibilityRole={onHint || motion ? "button" : undefined}
      accessibilityLabel={onHint ? "Попросить подсказку у персонажа" : "Оживить персонажа Buildly"}
      onPress={() => { onHint?.(); setReplay(count => count + 1); }}>
      <Animated.View style={[local.fill, { transform: [
        { translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [0, movement.height] }) },
        { scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1, movement.scale] }) },
        { rotate: phase.interpolate({ inputRange: [0, 1], outputRange: ["0deg", movement.tilt] }) },
      ] }]}>
        <Image source={art[mood]} contentFit="contain" style={local.fill} />
      </Animated.View>
    </Pressable>
  );
}

const local = StyleSheet.create({ fill: { width: "100%", height: "100%" } });
