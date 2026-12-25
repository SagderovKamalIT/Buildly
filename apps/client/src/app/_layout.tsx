import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ProgressProvider } from "../learning/progress";
import { ActiveCourseProvider } from "../learning/active-course";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ProgressProvider>
        <ActiveCourseProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </ActiveCourseProvider>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
