import { GoogleGenAI } from "@google/genai";
import { buildSystemPrompt, buildUserPrompt, llmGradeJsonSchema, llmGradeSchema, type GradingJob, type LlmGrade } from "../grading-prompt";

/** Flash model with a free tier in Google AI Studio. Override via env. */
export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
let client: GoogleGenAI | undefined;

/** Free (Google AI Studio free tier). Needs GEMINI_API_KEY. */
export async function gradeWithGemini(job: GradingJob): Promise<LlmGrade> {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await client.models.generateContent({
    model: GEMINI_MODEL,
    contents: buildUserPrompt(job),
    config: {
      systemInstruction: buildSystemPrompt(job),
      responseMimeType: "application/json",
      responseJsonSchema: llmGradeJsonSchema(job.exam),
    },
  });
  const text = response.text;
  if (!text) throw new Error("Gemini returned no text");
  return llmGradeSchema(job.exam).parse(JSON.parse(text));
}
