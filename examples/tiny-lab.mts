// A whole lab in one file, to copy from. The City Museum teaches natural selection with its moths.
//
//   npm run tiny-lab                                  (Node 22.18 or newer)
//   npm run check-peer -- http://localhost:3010 --competency bio.selection.01
//   OPENLAB_URL=http://localhost:3010 npm run dev -w apps/learnsphere
//
// docs/PEERS.md explains the messages. A real lab would keep its lessons in a database, and its
// signing key in AGENT_PRIVATE_KEY.
import { createServer } from "node:http";
import { PROTOCOL_VERSION, handleAgentRequest, loadAgentKeys, newId, type ActivityRequest, type AgentCard, type PracticeSubmit } from "@learnsphere/protocol";

const PORT = Number(process.env.PORT ?? 3010);
const URL_ = process.env.PUBLIC_URL ?? `http://localhost:${PORT}`;
const ID = "city-museum";
const keys = loadAgentKeys(ID);

const card: AgentCard = {
  protocol: PROTOCOL_VERSION,
  id: ID,
  name: "City Museum",
  description: "Natural selection, told by our drawer of peppered moths.",
  url: URL_,
  endpoint: `${URL_}/agent`,
  intents: ["activity.request", "practice.submit"],
  publicKeys: [{ keyId: keys.keyId, alg: "Ed25519", publicKey: keys.publicKeyB64 }],
  policies: ["The answer key stays in the museum."],
};

const QUESTIONS = [
  {
    id: "m1",
    prompt: "Dark moths became common around Manchester in the 1800s. Why?",
    choices: ["Soot coloured their wings", "Birds missed them on sooty trees, so more of them had young"],
    answer: 1,
    note: "Soot changed the trees, not the moths. It changed which moths the birds could see.",
  },
  {
    id: "m2",
    prompt: "When the air got cleaner, dark moths became…",
    choices: ["rarer again", "even more common"],
    answer: 0,
    note: "On clean, pale trees it is the dark ones that stand out.",
  },
];

/** Lessons handed out so far, so practice is checked against something this lab really sent. */
const lessons = new Set<string>();

function makeLesson({ competency, level, gaps }: ActivityRequest) {
  if (competency.id !== "bio.selection.01") throw new Error("The museum only teaches natural selection.");
  const activityId = newId("act");
  lessons.add(activityId);
  return {
    activityId,
    level,
    title: level === "initial" ? "The moths of Manchester" : "The moths of Manchester, once more",
    material: `## One drawer, two centuries
- In 1800 nearly all the peppered moths in our drawer are pale, like the trees they sat on.
- By 1900, after a hundred years of coal smoke, nearly all of them are dark.
- No moth ever changed colour. The birds changed the odds.${gaps.length ? `\n\n**Look again at:** ${gaps.join("; ")}` : ""}`,
    simulation: {
      embedUrl: `${URL_}/drawer`,
      description: "Pull open the drawer for a year and see which moths were caught.",
      states: [
        { id: "clean", label: "Clean trees" },
        { id: "sooty", label: "Sooty trees" },
      ],
    },
    practice: QUESTIONS.map(({ id, prompt, choices }) => ({ id, prompt, choices })), // The answers stay here.
  };
}

function checkPractice({ activityId, answers }: PracticeSubmit) {
  if (!lessons.has(activityId)) throw new Error("The museum didn't hand out this lesson.");
  const feedback = QUESTIONS.map((q) => ({ questionId: q.id, correct: answers.find((a) => a.questionId === q.id)?.answer === q.choices[q.answer], note: q.note }));
  const correct = feedback.filter((f) => f.correct).length;
  return { activityId, correct, total: feedback.length, feedback, summary: `Practice ${correct}/${feedback.length} correct.` };
}

/** The simulation: a page that other sites may frame. It tells them what the student saw. */
const DRAWER = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>The moth drawer</title>
<style>body{margin:0;padding:16px;font:17px/1.5 system-ui}#drawer{display:grid;grid-template-columns:repeat(10,1fr);gap:6px;padding:14px;border-radius:12px;background:#d8d2c2}
#drawer i{aspect-ratio:1.6;border-radius:60% 60% 40% 40%;background:#f3efe2;outline:1px solid #0003}#drawer i.dark{background:#2d2a26}input{width:100%}</style>
<label>Year <b id="year">1800</b><input id="slider" type="range" min="1800" max="2000" step="10" value="1800"></label><div id="drawer"></div><p id="say"></p>
<script>
const $ = (id) => document.getElementById(id), tell = (message) => parent !== window && parent.postMessage(message, "*");
function draw(touched) {
  const year = +$("slider").value, sooty = year >= 1860 && year <= 1960;
  const dark = Math.round(98 / (1 + Math.exp((1865 - year) / 12)) * (1 / (1 + Math.exp((year - 1975) / 7))));
  $("year").textContent = year;
  $("drawer").innerHTML = Array.from({ length: 50 }, (_, i) => '<i class="' + ((i * 37) % 50 < dark / 2 ? "dark" : "") + '"></i>').join("");
  $("say").textContent = (sooty ? "Sooty" : "Clean") + " trees: about " + dark + " of 100 moths are dark.";
  if (touched) tell({ type: "openlab.sim.interaction", data: { state: sooty ? "sooty" : "clean", observation: $("say").textContent + " (" + year + ")", at: new Date().toISOString() } });
  tell({ type: "openlab.sim.size", height: document.documentElement.offsetHeight });
}
$("slider").addEventListener("input", () => draw(true)); draw(false);
</script></html>`;

createServer(async (req, res) => {
  const send = (type: string, body: string, status = 200) => res.writeHead(status, { "content-type": type, "access-control-allow-origin": "*" }).end(body);
  if (req.url === "/.well-known/agent.json") return send("application/json", JSON.stringify(card));
  if (req.url === "/drawer") return send("text/html; charset=utf-8", DRAWER);
  if (req.url !== "/agent" || req.method !== "POST") return send("text/plain", "City Museum. Our agent card is at /.well-known/agent.json", req.url === "/" ? 200 : 404);
  const body: Buffer[] = [];
  for await (const chunk of req) body.push(chunk);
  // Checks the message against the contract, calls the right function and signs the answer.
  const reply = await handleAgentRequest(new Request(card.endpoint, { method: "POST", body: Buffer.concat(body) }), ID, keys, {
    "activity.request": makeLesson,
    "practice.submit": checkPractice,
  });
  send("application/json", await reply.text(), reply.status);
}).listen(PORT, () => console.log(`City Museum on ${URL_}`));
