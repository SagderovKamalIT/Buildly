import type { CourseId } from "./lessons";

export const courseIcons: Record<CourseId, number> = {
  javascript: require("../../assets/javascript.png"),
  python: require("../../assets/python.png"),
  typescript: require("../../assets/typescript.png"),
  java: require("../../assets/java.png"),
  csharp: require("../../assets/csharp.png"),
  go: require("../../assets/go.png"),
};
