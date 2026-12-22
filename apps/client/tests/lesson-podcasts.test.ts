import assert from "node:assert/strict";
import { statSync } from "node:fs";
import test from "node:test";

import { lessonModules } from "../src/learning/lessons.ts";
import { formatAudioTime, getLessonPodcast, lessonPodcasts } from "../src/learning/lesson-podcasts.ts";

test("each course topic has one full-length podcast with a local recording and transcript", () => {
  assert.deepEqual(lessonPodcasts.map(({ id }) => id), lessonModules.map(({ id }) => id));
  for (const podcast of lessonPodcasts) {
    assert.equal(getLessonPodcast(podcast.id), podcast);
    assert.ok(podcast.durationSeconds >= 40);
    assert.ok(podcast.paragraphs.join(" ").split(/\s+/).length >= 70);
    const audio = new URL(`../assets/lesson-podcasts/${podcast.id}.mp3`, import.meta.url);
    assert.ok(statSync(audio).size >= 200_000);
  }
  assert.equal(getLessonPodcast("missing"), undefined);
  assert.equal(formatAudioTime(51.5), "0:51");
  assert.equal(formatAudioTime(61), "1:01");
});
