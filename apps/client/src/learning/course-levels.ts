import type { CourseId } from "./lessons.ts";

export const courseLevels = {
  beginner: "Новичок",
  intermediate: "Средний",
  advanced: "Продвинутый",
} as const;

export type CourseLevel = keyof typeof courseLevels;
export type CourseSelection = { courseId: CourseId; level: CourseLevel };
export const courseLevelIds = ["beginner", "intermediate", "advanced"] as const;

export function getCourseLevel(value: string | null | undefined): CourseLevel | undefined {
  return value && Object.hasOwn(courseLevels, value) ? value as CourseLevel : undefined;
}
