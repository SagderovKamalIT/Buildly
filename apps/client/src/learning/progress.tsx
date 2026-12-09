import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren } from "react";

import { completeLesson, lessonXp, readProgress } from "./lessons";
import type { Lesson } from "./lessons";

const storageKey = "buildly.progress.v1";

type Progress = {
  completed: readonly string[];
  xp: number;
  ready: boolean;
  error: string | null;
  submit: (lesson: Lesson, answer: number) => Promise<boolean>;
};

const ProgressContext = createContext<Progress | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const [completed, setCompleted] = useState<readonly string[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queue = useRef(Promise.resolve<readonly string[]>([]));

  useEffect(() => {
    const load = AsyncStorage.getItem(storageKey).then(readProgress);
    queue.current = load;
    load.then(value => {
      setCompleted(value);
      setReady(true);
    }, () => setError("Не удалось загрузить прогресс. Перезапусти приложение."));
  }, []);

  async function submit(lesson: Lesson, answer: number) {
    if (!ready || answer !== lesson.correct) return false;
    const previousUpdate = queue.current;
    const update = previousUpdate.then(async previous => {
      const next = completeLesson(previous, lesson, answer);
      if (next !== previous) await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      setCompleted(next);
      return next;
    });
    queue.current = update.catch(() => previousUpdate);
    await update;
    return true;
  }

  return (
    <ProgressContext.Provider value={{ completed, xp: completed.length * lessonXp, ready, error, submit }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error("Missing progress provider");
  return progress;
}
