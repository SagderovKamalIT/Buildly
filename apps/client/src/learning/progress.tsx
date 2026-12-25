import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren } from "react";

import { emailSignInAvailable, onSessionChange } from "../auth/client";
import { readAccountProgress, submitAccountAttempt } from "./account-progress";
import { readLearningProgress, recordCompletion, summarizeActivity } from "./activity";
import type { LearningProgress } from "./activity";
import { checkLessonPractice } from "./code-exercises";
import type { LessonPractice } from "./code-exercises";
import { isLessonUnlocked, lessonXp } from "./lessons";
import type { Lesson } from "./lessons";

const storageKey = "buildly.progress.v1";
const emptyProgress: LearningProgress = { completed: [], days: {} };

type Progress = {
  userId: string | null;
  completed: readonly string[];
  activity: ReturnType<typeof summarizeActivity>;
  xp: number;
  ready: boolean;
  error: string | null;
  reload: () => void;
  submitPractice: (lesson: Lesson, practice: LessonPractice) => Promise<boolean>;
};

const ProgressContext = createContext<Progress | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const [progress, setProgress] = useState(emptyProgress);
  const { completed, days } = progress;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const queue = useRef(Promise.resolve<unknown>(undefined));
  const version = useRef(0);
  const renderedVersion = version.current;

  const reload = useCallback(() => {
    const current = ++version.current;
    setReady(false);
    setError(null);
    setUserId(null);
    setProgress(emptyProgress);
    const load = queue.current.then(async () => {
      if (current !== version.current) return;
      const account = emailSignInAvailable ? await readAccountProgress() : null;
      const value = account?.progress ?? readLearningProgress(await AsyncStorage.getItem(storageKey));
      if (current !== version.current) return;
      setUserId(account?.userId ?? null);
      setProgress(value);
      setReady(true);
    }).catch(() => {
      if (current === version.current) setError("Не удалось загрузить прогресс. Попробуй ещё раз.");
    });
    queue.current = load;
  }, []);
  const invalidate = useCallback(() => { version.current++; }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onSessionChange(reload);
    queueMicrotask(() => { if (active) reload(); });
    return () => {
      active = false;
      unsubscribe();
      invalidate();
    };
  }, [invalidate, reload]);

  async function submitPractice(lesson: Lesson, practice: LessonPractice) {
    const current = renderedVersion;
    if (!ready) throw new Error("Прогресс ещё загружается.");
    const update = queue.current.then(async () => {
      if (current !== version.current) throw new Error("Аккаунт изменился.");
      if (userId) {
        const result = await submitAccountAttempt(userId, { lessonId: lesson.id, ...practice });
        if (current !== version.current) throw new Error("Аккаунт изменился.");
        if (result.correct) setProgress(result.progress);
        return result.correct;
      }
      if (!checkLessonPractice(lesson, practice)) return false;
      const previous = readLearningProgress(await AsyncStorage.getItem(storageKey));
      if (current !== version.current) throw new Error("Аккаунт изменился.");
      if (!isLessonUnlocked(lesson.id, previous.completed)) throw new Error("Сначала пройди предыдущие уроки модуля.");
      const next = recordCompletion(previous, lesson, practice.answer);
      if (next !== previous) await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      if (current !== version.current) throw new Error("Аккаунт изменился.");
      setProgress(next);
      return true;
    });
    queue.current = update.catch(() => undefined);
    return update;
  }

  const today = userId ? new Date(new Date().toISOString().slice(0, 10) + "T12:00:00") : undefined;
  return (
    <ProgressContext.Provider value={{
      userId, completed, activity: summarizeActivity(days, today), xp: completed.length * lessonXp, ready, error, reload,
      submitPractice,
    }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error("Missing progress provider");
  return progress;
}
