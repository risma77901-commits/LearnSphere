import assert from "node:assert/strict";
import { test } from "node:test";
import { ActivityResponse, COMPETENCIES } from "@learnsphere/protocol";
import { buildActivityContent, createActivity, gradePractice } from "../../apps/openlab/lib/content.ts";
import { LESSONS } from "../../apps/openlab/lib/lessons.ts";

const LEVELS = ["initial", "remedial"] as const;

for (const { id, short } of COMPETENCIES) {
  test(`${short}: every question can be answered, and has an explanation`, () => {
    const questions = LEVELS.flatMap((level) => LESSONS[id][level].questions);
    assert.equal(new Set(questions.map((q) => q.id)).size, questions.length, "ids are unique");
    for (const q of questions) {
      assert.ok(q.choices.includes(q.answer), `${q.id}: "${q.answer}" is one of the choices`);
      assert.equal(new Set(q.choices).size, q.choices.length, `${q.id}: no choice twice`);
      assert.ok(q.note.length > 20, `${q.id}: has an explanation`);
    }
  });

  test(`${short}: the lesson that leaves OpenLab has no answers in it`, () => {
    for (const level of LEVELS) {
      const lesson = { activityId: "act_test", ...buildActivityContent(id, level) };
      assert.equal(ActivityResponse.safeParse(lesson).success, true);
      for (const q of lesson.practice) assert.deepEqual(Object.keys(q).sort(), ["choices", "id", "prompt"]);
      const text = JSON.stringify(lesson);
      for (const q of LESSONS[id][level].questions) assert.ok(!text.includes(q.note), `${q.id}: the explanation comes after the answer`);
    }
  });

  test(`${short}: practice is checked against the right lesson`, async () => {
    const { activityId } = await createActivity({ competency: { id, title: "" }, level: "initial", gaps: [] });
    const { questions } = LESSONS[id].initial;
    const right = questions.map((q) => ({ questionId: q.id, answer: q.answer }));
    assert.equal((await gradePractice({ activityId, answers: right, interactions: [] })).correct, questions.length);
    const wrong = questions.map((q) => ({ questionId: q.id, answer: q.choices.find((c) => c !== q.answer)! }));
    assert.equal((await gradePractice({ activityId, answers: wrong, interactions: [] })).correct, 0);
    assert.equal((await gradePractice({ activityId, answers: [], interactions: [] })).correct, 0);
  });
}

test("a second lesson says what the examiner missed", () => {
  assert.match(buildActivityContent("geo.plate-quake.01", "remedial", ["Why slabs stay cold"]).material, /- Why slabs stay cold$/);
});

test("OpenLab turns down topics it doesn't teach", () => {
  assert.throws(() => buildActivityContent("no.such.topic", "initial"), /no lesson/);
});
