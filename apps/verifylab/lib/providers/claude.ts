import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { buildUserPrompt, LlmGrade, SYSTEM_PROMPT, type EssayToGrade } from "../grading-prompt";

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";
let client: Anthropic | undefined;

/** Paid (optional). Needs ANTHROPIC_API_KEY. */
export async function gradeWithClaude(items: EssayToGrade[]): Promise<LlmGrade> {
  client ??= new Anthropic({ timeout: 90_000, maxRetries: 1 });
  const response = await client.beta.messages.parse({
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(LlmGrade) },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(items) }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined to grade (refusal)");
  if (response.stop_reason === "max_tokens") throw new Error("Grading output was cut off (max_tokens)");
  if (!response.parsed_output) throw new Error("Claude output did not match the schema");
  return response.parsed_output;
}
