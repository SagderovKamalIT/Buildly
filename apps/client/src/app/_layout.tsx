import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ProgressProvider } from "../learning/progress";
import { ActiveCourseProvider } from "../learning/active-course";
import { ThemeProvider, useTheme } from "../theme/theme";

function Navigation() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ProgressProvider>
          <ActiveCourseProvider>
            <Navigation />
          </ActiveCourseProvider>
        </ProgressProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
