import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren } from "react";

import { defaultCourseSelection, readCourseSelection } from "./lessons";
import type { CourseId } from "./lessons";
import type { CourseLevel, CourseSelection } from "./course-levels";

const storageKey = "buildly.activeCourse.v1";
const ActiveCourse = createContext<CourseSelection & {
  ready: boolean;
  saving: boolean;
  error: string | null;
  selectCourse: (id: CourseId, level: CourseLevel) => Promise<boolean>;
} | null>(null);

export function ActiveCourseProvider({ children }: PropsWithChildren) {
  const [selection, setSelection] = useState(defaultCourseSelection);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey).then(
      stored => { if (active) setSelection(readCourseSelection(stored)); },
      () => { if (active) setError("Не удалось загрузить выбранный курс. Выбери его снова."); },
    ).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  async function selectCourse(courseId: CourseId, level: CourseLevel) {
    if (!ready || busy.current) return false;
    if (selection.courseId === courseId && selection.level === level && !error) return true;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      const next = { courseId, level };
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      setSelection(next);
      return true;
    } catch {
      setError("Не удалось сохранить выбранный курс. Попробуй ещё раз.");
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return <ActiveCourse.Provider value={{ ...selection, ready, saving, error, selectCourse }}>{children}</ActiveCourse.Provider>;
}

export function useActiveCourse() {
  const active = useContext(ActiveCourse);
  if (!active) throw new Error("Missing active course provider");
  return active;
}
