import { Link } from "expo-router";
import type { Href } from "expo-router";
import type { PropsWithChildren, ReactNode } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themedStyles, useTheme } from "../theme/theme";
import { radii, sizes, spacing } from "../theme/tokens";
import type { AppColors } from "../theme/tokens";

const navigation = [
  { href: "/home", name: "Главная", image: require("../../assets/home.png") },
  { href: "/lessons", name: "Уроки", image: require("../../assets/lessons.png") },
  { href: "/achievements", name: "Достижения", image: require("../../assets/achievements-nav.png") },
  { href: "/assistant", name: "Помощник", image: undefined },
  { href: "/profile", name: "Профиль", image: require("../../assets/profile.png") },
] as const;

export function Screen({ children, menu = true, scroll = true, footer, contentStyle }: PropsWithChildren<{
  menu?: boolean; scroll?: boolean; footer?: ReactNode; contentStyle?: StyleProp<ViewStyle>;
}>) {
  const styles = useScreenStyles();
  return (
    <SafeAreaView style={styles.safe}>
      <ThemeToggle />
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={[styles.content, contentStyle]}>{children}</View>
        </ScrollView>
      ) : children}
      {footer}
      {menu && (
        <View style={styles.navigation}>
          {navigation.map(item => (
            <Link key={item.href} href={item.href} replace asChild>
              <Pressable accessibilityRole="link" style={styles.navButton}>
                {item.image ? <Image source={item.image} style={[styles.navIcon, styles.navImage]} resizeMode="contain" /> : <AssistantIcon />}
                <Text style={styles.navLink}>{item.name}</Text>
              </Pressable>
            </Link>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

function AssistantIcon() {
  const styles = useScreenStyles();
  return (
    <View style={styles.navIcon} accessible={false}>
      <View style={styles.bubble} />
      <View style={styles.bubbleTail} />
    </View>
  );
}

export function Action({ label, onPress, disabled = false }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const styles = useScreenStyles();
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.action, (disabled || pressed) && styles.dimmed]}>
      <Text style={styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}

export function ActionLink({ href, label }: { href: Href; label: string }) {
  const styles = useScreenStyles();
  return <Link href={href} style={[styles.action, styles.primaryLabel, styles.link]}>{label}</Link>;
}

function ThemeToggle() {
  const { mode, colors, toggle } = useTheme();
  const styles = useScreenStyles();
  return (
    <View style={styles.toolbar}>
      <Pressable onPress={toggle} style={styles.themeCaption}
        accessible={false} importantForAccessibility="no">
        <Text style={styles.muted}>Тёмная тема</Text>
      </Pressable>
      <Switch accessibilityLabel="Тёмная тема" value={mode === "dark"} onValueChange={toggle}
        trackColor={{ false: colors.outline, true: colors.accent }} thumbColor={mode === "dark" ? colors.onPrimary : colors.surface} />
    </View>
  );
}

export const makeScreenStyles = (colors: AppColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, alignItems: "center" },
  content: {
    width: "100%", maxWidth: sizes.mobileFrameWidth * 1.5, flexGrow: 1,
    padding: spacing.screenInset, gap: spacing.headerGap,
  },
  toolbar: { alignSelf: "center", width: "100%", maxWidth: sizes.mobileFrameWidth * 3, minHeight: sizes.buttonHeight,
    flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: spacing.headerGap / 2,
    paddingHorizontal: spacing.screenInset, borderBottomWidth: 1, borderColor: colors.border },
  themeCaption: { minHeight: sizes.buttonHeight, justifyContent: "center" },
  navigation: {
    width: "100%", maxWidth: sizes.mobileFrameWidth * 1.5, alignSelf: "center",
    flexDirection: "row", justifyContent: "space-around",
    borderTopWidth: 1, borderColor: colors.border,
  },
  navButton: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, minHeight: sizes.buttonHeight },
  navIcon: { width: 18, height: 18 },
  navImage: { tintColor: colors.textMuted },
  navLink: { color: colors.textMuted, fontSize: 10, textAlign: "center" },
  bubble: { position: "absolute", top: 2, left: 2, width: 14, height: 11, borderWidth: 1, borderColor: colors.textMuted, borderRadius: 4 },
  bubbleTail: { position: "absolute", top: 10, left: 5, width: 4, height: 4, borderBottomWidth: 1, borderRightWidth: 1, borderColor: colors.textMuted, backgroundColor: colors.background, transform: [{ rotate: "45deg" }] },
  title: { color: colors.text, fontSize: 32, fontWeight: "700" },
  subtitle: { color: colors.text, fontSize: 18, fontWeight: "700" },
  body: { color: colors.text, fontSize: 15, lineHeight: 22 },
  muted: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  card: {
    padding: spacing.headerGap, gap: 8, borderWidth: 1,
    borderColor: colors.border, borderRadius: radii.button,
  },
  action: {
    minHeight: sizes.buttonHeight, borderRadius: radii.button, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.headerGap,
  },
  link: { lineHeight: sizes.buttonHeight, textAlign: "center" },
  actionLabel: { color: colors.text, fontSize: 15, fontWeight: "700" },
  primaryLabel: { color: colors.onPrimary, fontSize: 15, fontWeight: "700" },
  dimmed: { opacity: 0.55 },
  input: { minHeight: sizes.buttonHeight, color: colors.text, fontSize: 15 },
});

export const useScreenStyles = themedStyles(makeScreenStyles);
