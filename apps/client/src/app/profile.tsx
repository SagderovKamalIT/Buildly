import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { authRequest, emailSignInAvailable, onSessionChange } from "../auth/client";
import type { Account } from "../auth/client";
import { useActiveCourse } from "../learning/active-course";
import { courseIcons } from "../learning/course-icons";
import { courseLevels } from "../learning/course-levels";
import { countCourseLessons, courseCatalog, getCourseLessonCount, lessonXp, resolveCourseSelection } from "../learning/lessons";
import { useProgress } from "../learning/progress";
import { ProfileIdentity } from "../profile/profile-identity";
import { radii, sizes, spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, ActionLink, Screen, useScreenStyles } from "../ui/screen";

type Session =
  | { kind: "loading" | "error" }
  | { kind: "ready"; user: Account | null };

function useProfileSession() {
  const [session, setSession] = useState<Session>(
    emailSignInAvailable ? { kind: "loading" } : { kind: "ready", user: null },
  );
  const request = useRef<AbortController | null>(null);

  const retry = useCallback(() => {
    request.current?.abort();
    const current = new AbortController();
    request.current = current;
    setSession({ kind: "loading" });
    const timeout = setTimeout(() => current.abort(), 12_000);
    void authRequest<{ user: Account | null }>("me", undefined, current.signal).then(
      ({ user }) => { if (request.current === current) setSession({ kind: "ready", user }); },
      () => { if (request.current === current) setSession({ kind: "error" }); },
    ).finally(() => clearTimeout(timeout));
  }, []);

  useFocusEffect(useCallback(() => {
    if (!emailSignInAvailable) return;
    const unsubscribe = onSessionChange(retry);
    retry();
    return () => {
      unsubscribe();
      request.current?.abort();
      request.current = null;
    };
  }, [retry]));

  return { session, retry };
}

export default function Profile() {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { completed, ready, error, reload, userId } = useProgress();
  const active = useActiveCourse();
  const { course: requestedCourse, level } = useLocalSearchParams<{ course?: string; level?: string }>();
  const selected = resolveCourseSelection(requestedCourse, level, active);
  const course = courseCatalog[selected.courseId];
  const { session, retry } = useProfileSession();
  const account = session.kind === "ready" ? session.user : null;
  const matchingProgress = session.kind === "ready" && userId === (account?.id ?? null);
  const mismatch = session.kind === "ready" && ready && !matchingProgress;
  const count = countCourseLessons(completed, course.id, selected.level);
  const total = getCourseLessonCount(course.id, selected.level);
  const percent = Math.round(count / total * 100);

  return (
    <Screen>
      <View style={local.profile}>
        <Text accessibilityRole="header" style={styles.title}>Профиль</Text>
        <View style={[styles.card, local.panel]}>
          {session.kind === "loading" && (
            <Text accessibilityLiveRegion="polite" style={styles.muted}>Загружаем профиль…</Text>
          )}
          {session.kind === "error" && (
            <>
              <Text accessibilityRole="alert" style={styles.body}>Не удалось загрузить данные аккаунта.</Text>
              <Action label="Повторить загрузку профиля" onPress={retry} />
            </>
          )}
          {session.kind === "ready" && (
            <>
              <ProfileIdentity key={account?.id ?? "guest"} accountId={account?.id} email={account?.email} />
              {emailSignInAvailable && (
                <ActionLink href="/sign-in" label={account ? "Настройки входа" : "Войти по почте"} />
              )}
            </>
          )}
        </View>

        {session.kind === "ready" && active.ready && (
          <View style={[styles.card, local.panel]}>
            <View style={local.course}>
              <Image accessible={false} source={courseIcons[course.id]} style={local.courseIcon} />
              <Text accessibilityRole="header" style={styles.subtitle}>{course.title}</Text>
            </View>
            <Text style={styles.muted}>{courseLevels[selected.level]}</Text>
            {error || mismatch ? (
              <>
                <Text accessibilityRole="alert" style={styles.body}>{error ?? "Прогресс аккаунта требует обновления."}</Text>
                <Action label="Повторить загрузку прогресса" onPress={() => { reload(); if (mismatch) retry(); }} />
              </>
            ) : ready && matchingProgress ? (
              <>
                <View style={local.metrics}>
                  <Text style={styles.actionLabel}>Пройдено {count} из {total}</Text>
                  <Text style={styles.muted}>{count * lessonXp} XP</Text>
                </View>
                <View accessibilityRole="progressbar" accessibilityLabel="Прогресс курса"
                  accessibilityValue={{ min: 0, max: total, now: count }} style={local.track}>
                  <View style={[local.fill, { width: `${percent}%` }]} />
                </View>
              </>
            ) : <Text accessibilityLiveRegion="polite" style={styles.muted}>Загружаем прогресс…</Text>}
          </View>
        )}
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  profile: { width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center", gap: spacing.headerGap },
  panel: { backgroundColor: colors.surface, borderColor: colors.outline, gap: spacing.headerGap / 2 },
  course: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap / 2 },
  courseIcon: { width: sizes.featureIcon / 2, height: sizes.featureIcon / 2 },
  metrics: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.headerGap / 2 },
  track: { height: 6, borderRadius: radii.button, backgroundColor: colors.track, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.accent },
}));
