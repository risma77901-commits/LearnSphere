// LearnSphere's words for the assistant mount (site.js): the greeting and the
// confirmation dialog for each irreversible action. reviewDetails runs the same
// read-only checks as the actions (site-actions.js), so the student sees exactly what
// will be sent, and no dialog opens for a call the site would refuse.
import { checkEssays, checkPractice } from "./site-actions.js";

export const GREETING =
  "Hi! I'm LearnSphere's tutor. Pick a lesson and I'll start it: earthquakes, natural selection, or how polls go wrong. I can explain the material, hand in your answers once you confirm, and ask VerifyLab whether your Passport is genuine. I won't write your essay. Nice try, though.";

export const DIALOGS = {
  submit_practice: {
    title: "Send these practice answers to OpenLab?",
    sentence: "OpenLab will check them with its private answer keys. Then VerifyLab writes new transfer scenarios for you.",
    confirm: "Send my answers",
    decline: "Not yet",
  },
  submit_essays: {
    title: "Send these essays to VerifyLab for grading?",
    sentence: "VerifyLab grades them against its rubric and signs the result. Your Learning Passport is updated, and you cannot take the essays back.",
    confirm: "Send for grading",
    decline: "Keep editing",
  },
};

export async function reviewDetails(action, args) {
  if (action === "submit_practice") {
    const check = await checkPractice(args);
    if (!check.ok) return { refusal: check.reason };
    return Object.fromEntries(check.answers.map((a) => [a.prompt, a.answer]));
  }
  if (action === "submit_essays") {
    const check = await checkEssays(args);
    if (!check.ok) return { refusal: check.reason };
    const details = { Assessment: check.assessmentId };
    for (const a of args.answers) details[`Essay ${a.scenarioId}`] = a.essay;
    return details;
  }
  return {};
}
