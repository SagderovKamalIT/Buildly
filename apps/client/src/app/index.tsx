import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, sizes, spacing, typography } from "../theme/tokens";

export default function Index() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Buildly</Text>
        <Text style={styles.description}>Технический экран B01</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: sizes.mobileFrameWidth,
    alignItems: "center",
    paddingHorizontal: spacing.screenInset,
  },
  title: {
    ...typography.brand,
    color: colors.brand,
    textAlign: "center",
  },
  description: {
    ...typography.featureTitle,
    color: colors.text,
    textAlign: "center",
  },
});
