import { buildSystemPrompt, buildUserPrompt, llmGradeJsonSchema, llmGradeSchema, type GradingJob, type LlmGrade } from "../grading-prompt";

/** Open-weight model on Groq that supports strict structured outputs. Override via env. */
export const GROQ_MODEL = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";

/** Free (GroqCloud free tier). Needs GROQ_API_KEY. OpenAI-compatible API. */
export async function gradeWithGroq(job: GradingJob): Promise<LlmGrade> {
  const res = await fetch(`${process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1"}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: buildSystemPrompt(job) },
        { role: "user", content: buildUserPrompt(job) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "rubric_grading", strict: true, schema: llmGradeJsonSchema(job.exam) },
      },
    }),
  });
  if (!res.ok) throw new Error(`Groq HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("Groq returned no content");
  return llmGradeSchema(job.exam).parse(JSON.parse(text));
}
