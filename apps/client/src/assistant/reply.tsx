import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";

import { radii, spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { useScreenStyles } from "../ui/screen";
import { formatReply } from "./reply-format";

export function AssistantReply({ text }: { text: string }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  return formatReply(text).map((block, index) => block.kind === "code" ? (
    <View key={index} style={local.codeBlock}>
      {block.language && <Text style={styles.muted}>{block.language}</Text>}
      <ScrollView horizontal keyboardShouldPersistTaps="handled">
        <Text selectable style={[styles.body, local.code]}>{block.text}</Text>
      </ScrollView>
    </View>
  ) : (
    <Text key={index} selectable style={styles.body}>
      {block.parts.map((part, partIndex) => (
        <Text key={partIndex} style={part.kind === "bold" ? local.bold : part.kind === "code" ? local.inlineCode : undefined}>
          {part.text}
        </Text>
      ))}
    </Text>
  ));
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  bold: { fontWeight: "700" },
  code: { fontFamily: Platform.select({ ios: "Menlo", android: "monospace", web: "monospace" }) },
  inlineCode: {
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace", web: "monospace" }),
    backgroundColor: colors.warmSurface,
  },
  codeBlock: { backgroundColor: colors.background, borderRadius: radii.featureIcon, padding: spacing.headerGap / 2 },
}));
