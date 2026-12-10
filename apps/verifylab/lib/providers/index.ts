import type { EssayToGrade, LlmGrade } from "../grading-prompt";
import { CLAUDE_MODEL, gradeWithClaude } from "./claude";
import { GEMINI_MODEL, gradeWithGemini } from "./gemini";
import { GROQ_MODEL, gradeWithGroq } from "./groq";

export type ProviderName = "gemini" | "groq" | "claude";

interface Provider {
  name: ProviderName;
  model: string;
  available: () => boolean;
  grade: (items: EssayToGrade[]) => Promise<LlmGrade>;
}

const PROVIDERS: Provider[] = [
  { name: "gemini", model: GEMINI_MODEL, available: () => !!process.env.GEMINI_API_KEY, grade: gradeWithGemini },
  { name: "groq", model: GROQ_MODEL, available: () => !!process.env.GROQ_API_KEY, grade: gradeWithGroq },
  { name: "claude", model: CLAUDE_MODEL, available: () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN), grade: gradeWithClaude },
];

/**
 * VERIFYLAB_GRADER:
 *  - auto (default): coba penyedia yang key-nya ada, urutan gemini → groq → claude
 *  - gemini | groq | claude: hanya penyedia itu
 *  - stub: tanpa LLM
 * Bila semua gagal, pemanggil memakai stub kata kunci.
 */
export function providerChain(): Provider[] {
  const mode = (process.env.VERIFYLAB_GRADER ?? "auto").toLowerCase();
  if (mode === "stub") return [];
  if (mode === "auto") return PROVIDERS.filter((p) => p.available());
  return PROVIDERS.filter((p) => p.name === mode);
}
