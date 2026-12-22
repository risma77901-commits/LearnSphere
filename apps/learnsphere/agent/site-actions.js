// Registers LearnSphere's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action calls the same same-origin API the page's own buttons call
// (/api/session/...), so the assistant and the page follow one set of rules. The server
// then talks to OpenLab and VerifyLab, checks VerifyLab's Ed25519 signature and updates
// the Learning Passport. Refusals come back as {ok: false, reason}; a thrown error is
// reported to the agent as an "unknown" outcome.

/** Tell the React page that work started or the session changed, so it shows it. */
function notify(type, detail) {
  window.dispatchEvent(new CustomEvent(type, { detail }));
}

/** The learning session open on this page, from /learn/<id> or /passport/<id>. */
export function currentSessionId() {
  const m = /^\/(?:learn|passport)\/([^/?#]+)/.exec(location.pathname);
  return m ? decodeURIComponent(m[1]) : null;
}

async function readState() {
  const id = currentSessionId();
  const url = new URL("/api/learner-state", location.origin);
  if (id) url.searchParams.set("sessionId", id);
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`LearnSphere could not read the page (HTTP ${res.status}).`);
  const data = await res.json();
  data.page = location.pathname;
  return data;
}

/** POST to the page's own session API and refresh the page with the result. */
async function postSession(path, body, busyText) {
  const id = currentSessionId();
  if (!id) return { ok: false, reason: "No learning session is open. Start one first." };
  notify("learnsphere:busy", busyText);
  try {
    const res = await fetch(`/api/session/${encodeURIComponent(id)}/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 404) return { ok: false, reason: "This learning session was not found." };
    // 400/409: the server refused before contacting any agent, so nothing changed.
    if (res.status === 400 || res.status === 409) return { ok: false, reason: data.error || `HTTP ${res.status}` };
    if (!res.ok) {
      // The server ran the step, and an agent call failed; the session holds the trace.
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return { ok: true, stateAfter: (await readState()).session };
  } finally {
    notify("learnsphere:busy", null);
    notify("learnsphere:session-updated", id);
  }
}

/** Check what submit_practice would send, without sending it. Shared with the dialog. */
export async function checkPractice(args) {
  const state = await readState();
  const s = state.session;
  if (!s) return { ok: false, reason: "No learning session is open. Start one first." };
  if (s.stage !== "practice" || !s.activity) return { ok: false, reason: `The session is at the ${s.stage} stage, not practice.` };
  const questions = s.activity.practiceQuestions;
  const answers = [];
  for (const q of questions) {
    const given = args.answers.find((a) => a.questionId === q.id);
    if (!given) return { ok: false, reason: `Question ${q.id} has no answer yet: "${q.prompt}"` };
    if (q.choices?.length && !q.choices.includes(given.answer)) {
      return { ok: false, reason: `"${given.answer}" is not a choice for ${q.id}. Choices: ${q.choices.join(", ")}.` };
    }
    answers.push({ questionId: q.id, answer: given.answer, prompt: q.prompt });
  }
  const unknown = args.answers.find((a) => !questions.some((q) => q.id === a.questionId));
  if (unknown) return { ok: false, reason: `There is no question ${unknown.questionId} in this activity.` };
  return { ok: true, answers };
}

/** Check what submit_essays would send, without sending it. Shared with the dialog. */
export async function checkEssays(args) {
  const state = await readState();
  const s = state.session;
  if (!s) return { ok: false, reason: "No learning session is open. Start one first." };
  if (s.stage !== "assessment" || !s.assessment) return { ok: false, reason: `The session is at the ${s.stage} stage, not assessment.` };
  for (const sc of s.assessment.scenarios) {
    const e = args.answers.find((a) => a.scenarioId === sc.id);
    if (!e || !e.essay.trim()) return { ok: false, reason: `Scenario ${sc.id} has no essay yet: "${sc.question}"` };
  }
  const unknown = args.answers.find((a) => !s.assessment.scenarios.some((sc) => sc.id === a.scenarioId));
  if (unknown) return { ok: false, reason: `There is no scenario ${unknown.scenarioId} in this assessment.` };
  return { ok: true, assessmentId: s.assessment.assessmentId };
}

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.stateAction());
    actions.register(SiteActions.startAction());
    actions.register(SiteActions.practiceAction());
    actions.register(SiteActions.essaysAction());
  }

  static stateAction() {
    return {
      name: "get_learning_state",
      description:
        "Read what the student sees now: the competencies LearnSphere offers and, on a learning page, the session (stage practice/assessment/done, OpenLab's material, simulation and practice questions, the practice result, VerifyLab's transfer scenarios and rubric, the Learning Passport status, score, gaps, assessmentId and Ed25519 signature, and recent agent activity). Changes nothing. Call it before answering about the student's progress, and again after any change: the student can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: readState,
    };
  }

  static startAction() {
    return {
      name: "start_learning",
      description:
        "Start a new learning session for a competency. LearnSphere asks OpenLab for material, a simulation and practice questions, then opens the learning page. Returns the new session. Call it only when the student asks to start.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          competencyId: {
            type: "string",
            enum: ["geo.plate-quake.01", "bio.selection.01", "stat.sampling.01"],
            description: "geo.plate-quake.01 = plates and earthquakes, bio.selection.01 = natural selection, stat.sampling.01 = samples and claims.",
          },
        },
        required: ["competencyId"],
        additionalProperties: false,
      },
      async execute(args) {
        notify("learnsphere:busy", "LearnSphere is asking OpenLab for material…");
        try {
          const res = await fetch("/api/session", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ competencyId: args.competencyId }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
          notify("learnsphere:navigate", `/learn/${data.id}`);
          return { ok: true, sessionId: data.id, page: `/learn/${data.id}` };
        } finally {
          notify("learnsphere:busy", null);
        }
      },
    };
  }

  static practiceAction() {
    return {
      name: "submit_practice",
      description:
        "Submit the student's practice answers. OpenLab checks them with its private answer keys, then VerifyLab writes new transfer scenarios. Pass one answer per question, using the question ids and the exact choice text the student chose. Only submit answers the student gave you; never choose answers for them. The browser asks the student to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        properties: {
          answers: {
            type: "array",
            minItems: 1,
            maxItems: 10,
            description: "One entry per practice question.",
            items: {
              type: "object",
              properties: {
                questionId: { type: "string", maxLength: 20, description: "Question id, such as q1, from get_learning_state." },
                answer: { type: "string", maxLength: 80, description: "The exact choice text the student picked." },
              },
              required: ["questionId", "answer"],
              additionalProperties: false,
            },
          },
        },
        required: ["answers"],
        additionalProperties: false,
      },
      async execute(args) {
        const check = await checkPractice(args);
        if (!check.ok) return check;
        const interactions = Array.isArray(window.__learnsphereInteractions) ? window.__learnsphereInteractions : [];
        return postSession(
          "practice",
          { answers: check.answers.map(({ questionId, answer }) => ({ questionId, answer })), interactions },
          "LearnSphere is asking OpenLab to check the practice, then asking VerifyLab for scenarios…",
        );
      },
    };
  }

  static essaysAction() {
    return {
      name: "submit_essays",
      description:
        "Submit the student's essays for VerifyLab's transfer scenarios. VerifyLab grades them on its server against its rubric and signs the result; LearnSphere verifies the signature and updates the Learning Passport, and requests remedial work from OpenLab if not mastered. Pass each essay exactly as the student wrote it. Never write, improve or complete an essay for the student. The browser asks the student to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        properties: {
          answers: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            description: "One entry per scenario.",
            items: {
              type: "object",
              properties: {
                scenarioId: { type: "string", maxLength: 40, description: "Scenario id, such as s-japan, from get_learning_state." },
                essay: { type: "string", maxLength: 4000, description: "The student's own essay, word for word." },
              },
              required: ["scenarioId", "essay"],
              additionalProperties: false,
            },
          },
        },
        required: ["answers"],
        additionalProperties: false,
      },
      async execute(args) {
        const check = await checkEssays(args);
        if (!check.ok) return check;
        return postSession("assessment", { answers: args.answers }, "VerifyLab is grading the essays against the rubric…");
      },
    };
  }
}

export function registerActions(actions) {
  SiteActions.registerActions(actions);
}
