// Does a site keep LearnSphere's contract? Ask before you connect it (Node 22.18 or newer):
//
//   npm run check-peer -- https://lab.example
//   npm run check-peer -- https://examiner.example --competency bio.selection.01
//
// It reads the site's agent card, sends the messages LearnSphere would send, and checks the
// answers with the same schemas and signature code. It starts one lesson and sits one exam with
// a useless answer; no student data is involved. Exit code 0: ready. 1: something to fix.
// docs/PEERS.md explains the contract.
import { parseArgs } from "node:util";
import {
  COMPETENCIES,
  IntentSchemas,
  PROTOCOL_VERSION,
  fetchAgentCard,
  findCompetency,
  keyFor,
  newId,
  verifyCredential,
  verifySignature,
  type AgentCard,
  type AgentReply,
  type AssessmentCredential,
  type Intent,
} from "@learnsphere/protocol";
import type { z } from "zod";

type Response_<I extends Intent> = z.infer<(typeof IntentSchemas)[I]["response"]>;

let failed = 0;
function report(ok: boolean, what: string, why?: string) {
  if (!ok) failed++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${!ok && why ? `\n       ${why}` : ""}`);
  return ok;
}

/** An error in words: schema errors as "field: problem". */
function explain(e: unknown): string {
  const issues = (e as { issues?: { path: PropertyKey[]; message: string }[] }).issues;
  return issues ? issues.map((i) => `${i.path.join(".") || "all of it"}: ${i.message}`).join("; ") : e instanceof Error ? e.message : String(e);
}

/** Post a message exactly as given, so that forbidden ones can be tried too. */
async function post(card: AgentCard, intent: Intent, payload: unknown): Promise<{ status: number; reply?: AgentReply }> {
  const message = { protocol: PROTOCOL_VERSION, messageId: newId("msg"), from: "learnsphere", to: card.id, intent, reason: "Checking the contract before connecting.", sentAt: new Date().toISOString(), payload };
  const res = await fetch(card.endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(message), signal: AbortSignal.timeout(60_000) });
  return { status: res.status, reply: (await res.json().catch(() => undefined)) as AgentReply | undefined };
}

/** Ask, then check the shape and the signature of the answer. */
async function ask<I extends Intent>(card: AgentCard, intent: I, payload: unknown, describe: (r: Response_<I>) => string): Promise<{ data: Response_<I>; raw: unknown } | undefined> {
  const { status, reply } = await post(card, intent, payload);
  if (reply?.status !== "ok") {
    report(false, `${intent}: answered`, reply?.error ? `${reply.error.code}: ${reply.error.message}` : `HTTP ${status} and no reply`);
    return undefined;
  }
  const parsed = IntentSchemas[intent].response.safeParse(reply.payload);
  if (!report(parsed.success, `${intent}: ${parsed.success ? describe(parsed.data as Response_<I>) : "fits the schema"}`, parsed.error && explain(parsed.error))) return undefined;
  const key = reply.signature && keyFor(card, reply.signature);
  report(!!key && (await verifySignature(reply.payload, reply.signature!, key)), `${intent}: signed with a key on the card`, "LearnSphere throws away replies whose signature doesn't fit.");
  return { data: parsed.data as Response_<I>, raw: reply.payload };
}

/** Property names in the lesson that would hand the student the answers. */
function leaks(value: unknown, path = ""): string[] {
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([k, v]) => [...(/^(answers?|answer_?keys?|correct|solutions?|keys?)$/i.test(k) ? [`${path}${k}`] : []), ...leaks(v, `${path}${k}.`)]);
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

async function checkLab(card: AgentCard, competency: { id: string; title: string }) {
  console.log(`\n${card.name} as a lab`);
  const first = await ask(card, "activity.request", { competency, level: "initial", gaps: [] }, (r) => `"${r.title}", ${plural(r.practice.length, "question")}`);
  if (!first) return;
  const { data: lesson, raw } = first;
  const leaked = leaks((raw as { practice: unknown }).practice);
  report(leaked.length === 0, "the lesson doesn't give the answers away", `Found: ${leaked.join(", ")}`);
  const sim = await fetch(lesson.simulation.embedUrl, { signal: AbortSignal.timeout(20_000) }).catch(() => undefined);
  const blocked = /deny|sameorigin/i.test(sim?.headers.get("x-frame-options") ?? "") || /frame-ancestors\s+('none'|'self')/i.test(sim?.headers.get("content-security-policy") ?? "");
  report(!!sim?.ok && !blocked, "the simulation opens inside another site", sim ? (blocked ? "Its headers forbid framing." : `HTTP ${sim.status}`) : "No answer");

  const answers = lesson.practice.map((q) => ({ questionId: q.id, answer: q.choices?.[0] ?? "I don't know" }));
  const checked = await ask(card, "practice.submit", { activityId: lesson.activityId, answers, interactions: [] }, (r) => `${r.correct} of ${r.total} right when guessing`);
  if (checked) report(lesson.practice.every((q) => checked.data.feedback.some((f) => f.questionId === q.id && f.note)), "every question gets an explanation");
  await ask(card, "activity.request", { competency, level: "remedial", gaps: ["Mixes up cause and effect"] }, (r) => `second lesson, "${r.title}"`);
  const unknown = await post(card, "activity.request", { competency: { id: "no.such.topic", title: "No such topic" }, level: "initial", gaps: [] });
  report(unknown.reply?.status === "error", "says no to a topic it doesn't have");
}

async function checkExaminer(card: AgentCard, competency: { id: string; title: string }) {
  console.log(`\n${card.name} as an examiner`);
  const activitySummary = { activityId: "act_check", level: "initial", topicsCovered: ["A contract check"], statesExplored: [], practiceScore: { correct: 1, total: 3 } };
  const smuggled = await post(card, "assessment.scenarios", { competency, activitySummary, answerKey: { q1: "convergent" } });
  report(smuggled.reply?.status === "error", "refuses a request with an answer key in it", "An examiner that accepts one can't claim it never saw it.");

  const exam = await ask(card, "assessment.scenarios", { competency, activitySummary }, (r) => plural(r.scenarios.length, "question"));
  if (!exam) return;
  report(!!exam.data.rubric, "students can read how it is marked before they write");
  const answers = exam.data.scenarios.map((s) => ({ scenarioId: s.id, essay: "I have no idea, but I am very confident about it." }));
  const graded = await ask(card, "assessment.grade", { assessmentId: exam.data.assessmentId, answers }, (r) => `${r.result.score} of ${r.result.maxScore} for a useless answer`);
  if (!graded) return;
  const { result, signature, credential } = graded.data;
  const signed = (graded.raw as { result: unknown }).result; // With fields the schema doesn't know: they are signed too.
  const key = keyFor(card, signature);
  report(result.status === "not_mastered", "a useless answer doesn't pass");
  report((result.score >= result.threshold) === (result.status === "mastered"), "the verdict follows from the score");
  report(!!key && (await verifySignature(signed, signature, key)), "the result has a signature of its own, for the Passport");
  report(result.assessmentId === exam.data.assessmentId && result.assessor.agentId === card.id && result.assessor.url === card.url, "the result names this exam and this examiner");
  const again = await post(card, "assessment.grade", { assessmentId: exam.data.assessmentId, answers });
  report((again.reply?.payload as { signature?: { value: string } } | null)?.signature?.value === signature.value, "asking twice gives the same result, not a second chance");
  if (credential) {
    const check = await verifyCredential(credential as unknown as AssessmentCredential).catch((e) => ({ ok: false as const, reason: String(e) }));
    report(check.ok, "the W3C credential checks out too", check.ok ? undefined : check.reason);
  }
}

const { values, positionals } = parseArgs({ allowPositionals: true, options: { competency: { type: "string" } } });
const competency = findCompetency(values.competency ?? COMPETENCIES[0].id);
if (positionals.length !== 1 || !competency) {
  console.log(`Usage: npm run check-peer -- <address of the site> [--competency ${COMPETENCIES.map((c) => c.id).join("|")}]`);
  process.exit(2);
}
try {
  const card = await fetchAgentCard(positionals[0]);
  console.log(`${card.name}, ${card.url}`);
  report(true, `agent card: valid, ${plural(card.publicKeys.length, "public key")}`);
  const topic = { id: competency.id, title: competency.title };
  const speaks = (...intents: Intent[]) => intents.every((i) => card.intents.includes(i));
  const lab = speaks("activity.request", "practice.submit");
  const examiner = speaks("assessment.scenarios", "assessment.grade");
  report(lab || examiner, "the card offers a lab's or an examiner's messages", `It lists: ${card.intents.join(", ") || "none"}`);
  report(!(lab && examiner), "teaches or examines, not both", "That is the whole point.");
  if (lab) await checkLab(card, topic);
  if (examiner) await checkExaminer(card, topic);
} catch (e) {
  report(false, `agent card at ${positionals[0]}`, explain(e));
}
console.log(failed ? `\n${plural(failed, "thing")} to fix.` : "\nReady to connect.");
process.exit(failed ? 1 : 0);
