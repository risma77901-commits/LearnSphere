import http from "node:http";
import fs from "node:fs";
// Scripted OpenAI-compatible model for the end-to-end check: it picks tool calls from
// keywords, so the whole agentic flow runs without a real LLM or key.
const LOG = process.env.MOCK_LLM_LOG ?? "/tmp/learnsphere-mock-llm.log";
const text = (m) => typeof m.content === "string" ? m.content : Array.isArray(m.content) ? m.content.map((p) => p.text ?? "").join("") : "";
function decide(body) {
  const msgs = body.messages ?? [];
  const tools = (body.tools ?? []).map((t) => t.function.name);
  const has = (re) => tools.find((n) => re.test(n));
  const users = msgs.filter((m) => m.role === "user");
  const U = text(users[users.length - 1] ?? {});
  const idxU = msgs.lastIndexOf(users[users.length - 1]);
  const after = msgs.slice(idxU + 1);
  const calls = after.filter((m) => m.role === "assistant" && m.tool_calls).flatMap((m) => m.tool_calls);
  const results = after.filter((m) => m.role === "tool");
  const last = results[results.length - 1];
  const lastName = last ? calls.find((c) => c.id === last.tool_call_id)?.function.name : null;
  const R = last ? text(last) : "";
  const call = (name, args) => ({ tool: { name, args } });
  const done = () => ({ content: `RESULT(${lastName}): ${R.slice(0, 600)}` });
  if (/start/i.test(U) && has(/start_learning/)) return calls.length ? done() : call(has(/start_learning/), { competencyId: "geo.plate-quake.01" });
  if (/practice/i.test(U) && has(/submit_practice/)) {
    if (calls.length) return done();
    const answers = [...U.matchAll(/\b([qr]\d)\s+([a-z ]+?)(?=,|$| [qr]\d)/g)].map((m) => ({ questionId: m[1], answer: m[2].trim() }));
    return call(has(/submit_practice/), { answers });
  }
  if (/essay/i.test(U) && has(/submit_essays/)) {
    if (!calls.length) return call(has(/get_learning_state/), {});
    if (lastName.endsWith("get_learning_state")) {
      const ids = [...new Set([...R.matchAll(/"id":"(s-[a-z]+)"/g)].map((m) => m[1]))];
      return call(has(/submit_essays/), { answers: ids.map((id) => ({ scenarioId: id, essay: /good/i.test(U) ? "This is a convergent boundary with subduction: the oceanic plate sinks into the mantle so brittle rock reaches deep, causing deep earthquakes along the sinking plate. Divergent boundaries give shallow quakes because the crust is thin and magma rises; transform faults slide horizontally, so quakes are shallow but strong because friction stress builds up." : "I am not sure." })) });
    }
    return done();
  }
  if (/verify|genuine/i.test(U) && has(/verifylab_assessor/)) {
    if (!calls.length) return call(has(/get_learning_state/), {});
    if (lastName.endsWith("get_learning_state")) {
      const a = /"assessmentId":"(asm_[^"]+)"/.exec(R)?.[1];
      const sig = /"value":"([^"]+)"/.exec(R)?.[1];
      return call(has(/verifylab_assessor/), { request: `Check assessmentId ${a} signature ${sig}` });
    }
    return done();
  }
  if (has(/verify_assessment/) && /asm_/.test(U)) {
    if (calls.length) return done();
    return call(has(/verify_assessment/), { assessmentId: /asm_\S+/.exec(U)[0], signature: /signature (\S+)/.exec(U)[1] });
  }
  if (/openlab|explain/i.test(U) && has(/openlab_guide/)) return calls.length ? done() : call(has(/openlab_guide/), { request: "Explain why subduction zones have deep earthquakes." });
  if (has(/get_learning_material/)) return calls.length ? done() : call(has(/get_learning_material/), { competencyId: "geo.plate-quake.01", level: "initial" });
  return { content: "OK mock reply" };
}
http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    fs.appendFileSync(LOG, JSON.stringify({ url: req.url, auth: req.headers.authorization ?? null, body: raw.slice(0, 20000) }) + "\n");
    if (!req.url.endsWith("/chat/completions")) { res.writeHead(404); return res.end("no"); }
    const body = JSON.parse(raw);
    const d = decide(body);
    const id = "cmpl-" + Math.random().toString(36).slice(2);
    const chunk = (delta, finish = null) => `data: ${JSON.stringify({ id, object: "chat.completion.chunk", model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
    if (body.stream) {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      if (d.tool) {
        res.write(chunk({ role: "assistant", tool_calls: [{ index: 0, id: "call_" + Math.random().toString(36).slice(2, 8), type: "function", function: { name: d.tool.name, arguments: JSON.stringify(d.tool.args) } }] }));
        res.write(chunk({}, "tool_calls"));
      } else {
        res.write(chunk({ role: "assistant", content: d.content }));
        res.write(chunk({}, "stop"));
      }
      res.end("data: [DONE]\n\n");
    } else {
      res.writeHead(200, { "Content-Type": "application/json" });
      const message = d.tool ? { role: "assistant", content: null, tool_calls: [{ id: "call_x", type: "function", function: { name: d.tool.name, arguments: JSON.stringify(d.tool.args) } }] } : { role: "assistant", content: d.content };
      res.end(JSON.stringify({ id, object: "chat.completion", choices: [{ index: 0, message, finish_reason: d.tool ? "tool_calls" : "stop" }] }));
    }
  });
}).listen(4000, "127.0.0.1", () => console.log("mock llm on 4000"));
