import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren } from "react";

import { readLearningProgress, recordCompletion, summarizeActivity } from "./activity";
import type { LearningProgress } from "./activity";
import { lessonXp } from "./lessons";
import type { Lesson } from "./lessons";

const storageKey = "buildly.progress.v1";

type Progress = {
  completed: readonly string[];
  activity: ReturnType<typeof summarizeActivity>;
  xp: number;
  ready: boolean;
  error: string | null;
  submit: (lesson: Lesson, answer: number) => Promise<boolean>;
};

const ProgressContext = createContext<Progress | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const [progress, setProgress] = useState<LearningProgress>({ completed: [], days: {} });
  const { completed, days } = progress;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queue = useRef(Promise.resolve<LearningProgress>({ completed: [], days: {} }));

  useEffect(() => {
    const load = AsyncStorage.getItem(storageKey).then(readLearningProgress);
    queue.current = load;
    load.then(value => {
      setProgress(value);
      setReady(true);
    }, () => setError("Не удалось загрузить прогресс. Перезапусти приложение."));
  }, []);

  async function submit(lesson: Lesson, answer: number) {
    if (!ready || answer !== lesson.correct) return false;
    const previousUpdate = queue.current;
    const update = previousUpdate.then(async previous => {
      const next = recordCompletion(previous, lesson, answer);
      if (next !== previous) await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      setProgress(next);
      return next;
    });
    queue.current = update.catch(() => previousUpdate);
    await update;
    return true;
  }

  return (
    <ProgressContext.Provider value={{ completed, activity: summarizeActivity(days), xp: completed.length * lessonXp, ready, error, submit }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error("Missing progress provider");
  return progress;
}
