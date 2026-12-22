import assert from "node:assert/strict";
import { statSync } from "node:fs";
import test from "node:test";

import { lessonPodcasts } from "../src/learning/lesson-podcasts.ts";
import { chooseTerm, matchAnswerOrder, newMatchRound, podcastMatches, selectClue } from "../src/learning/podcast-matches.ts";

test("each podcast has four distinct clues, answers and local recordings", () => {
  assert.deepEqual(Object.keys(podcastMatches), lessonPodcasts.map(({ id }) => id));
  assert.deepEqual([...matchAnswerOrder].sort(), [0, 1, 2, 3]);
  assert.ok(matchAnswerOrder.every((index, row) => index !== row));
  for (const [id, pairs] of Object.entries(podcastMatches)) {
    assert.equal(new Set(pairs.map(([term]) => term)).size, 4);
    assert.equal(new Set(pairs.map(([, clue]) => clue)).size, 4);
    pairs.forEach(([, clue], index) => {
      assert.ok(clue.length > 10);
      assert.ok(statSync(new URL(`../assets/podcast-matches/${id}-${index + 1}.mp3`, import.meta.url)).size > 4000);
    });
  }
});

test("a round counts only correct new pairs and allows a retry after an error", () => {
  assert.equal(chooseTerm(newMatchRound, 1), newMatchRound);
  const selected = selectClue(newMatchRound, 1);
  const wrong = chooseTerm(selected, 2);
  assert.deepEqual(wrong, { selected: 1, mistake: 2, matched: [] });
  assert.equal(selectClue(wrong, 2).mistake, null);
  const correct = chooseTerm(wrong, 1);
  assert.deepEqual(correct, { selected: null, mistake: null, matched: [1] });
  assert.equal(selectClue(correct, 1), correct);
  const next = selectClue(correct, 3);
  assert.equal(chooseTerm(next, 1), next);
  const completed = [3, 0, 2].reduce((round, index) => chooseTerm(selectClue(round, index), index), correct);
  assert.deepEqual(completed.matched, [1, 3, 0, 2]);
});
