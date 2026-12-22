import type { LessonPodcast } from "./lesson-podcasts";

export const podcastMatchAudio: Record<LessonPodcast["id"], readonly [number, number, number, number]> = {
  "variables": [
    require("../../assets/podcast-matches/variables-1.mp3"),
    require("../../assets/podcast-matches/variables-2.mp3"),
    require("../../assets/podcast-matches/variables-3.mp3"),
    require("../../assets/podcast-matches/variables-4.mp3"),
  ],
  "types": [
    require("../../assets/podcast-matches/types-1.mp3"),
    require("../../assets/podcast-matches/types-2.mp3"),
    require("../../assets/podcast-matches/types-3.mp3"),
    require("../../assets/podcast-matches/types-4.mp3"),
  ],
  "operators": [
    require("../../assets/podcast-matches/operators-1.mp3"),
    require("../../assets/podcast-matches/operators-2.mp3"),
    require("../../assets/podcast-matches/operators-3.mp3"),
    require("../../assets/podcast-matches/operators-4.mp3"),
  ],
  "strings": [
    require("../../assets/podcast-matches/strings-1.mp3"),
    require("../../assets/podcast-matches/strings-2.mp3"),
    require("../../assets/podcast-matches/strings-3.mp3"),
    require("../../assets/podcast-matches/strings-4.mp3"),
  ],
  "logical-operators": [
    require("../../assets/podcast-matches/logical-operators-1.mp3"),
    require("../../assets/podcast-matches/logical-operators-2.mp3"),
    require("../../assets/podcast-matches/logical-operators-3.mp3"),
    require("../../assets/podcast-matches/logical-operators-4.mp3"),
  ],
  "conditions": [
    require("../../assets/podcast-matches/conditions-1.mp3"),
    require("../../assets/podcast-matches/conditions-2.mp3"),
    require("../../assets/podcast-matches/conditions-3.mp3"),
    require("../../assets/podcast-matches/conditions-4.mp3"),
  ],
  "ternary-operator": [
    require("../../assets/podcast-matches/ternary-operator-1.mp3"),
    require("../../assets/podcast-matches/ternary-operator-2.mp3"),
    require("../../assets/podcast-matches/ternary-operator-3.mp3"),
    require("../../assets/podcast-matches/ternary-operator-4.mp3"),
  ],
  "arrays": [
    require("../../assets/podcast-matches/arrays-1.mp3"),
    require("../../assets/podcast-matches/arrays-2.mp3"),
    require("../../assets/podcast-matches/arrays-3.mp3"),
    require("../../assets/podcast-matches/arrays-4.mp3"),
  ],
  "functions": [
    require("../../assets/podcast-matches/functions-1.mp3"),
    require("../../assets/podcast-matches/functions-2.mp3"),
    require("../../assets/podcast-matches/functions-3.mp3"),
    require("../../assets/podcast-matches/functions-4.mp3"),
  ],
};
