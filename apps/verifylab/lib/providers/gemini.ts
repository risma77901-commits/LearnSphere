import { GoogleGenAI } from "@google/genai";
import { buildUserPrompt, LlmGrade, llmGradeJsonSchema, SYSTEM_PROMPT, type EssayToGrade } from "../grading-prompt";

/** Flash model with a free tier in Google AI Studio. Override via env. */
export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
let client: GoogleGenAI | undefined;

/** Free (Google AI Studio free tier). Needs GEMINI_API_KEY. */
export async function gradeWithGemini(items: EssayToGrade[]): Promise<LlmGrade> {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await client.models.generateContent({
    model: GEMINI_MODEL,
    contents: buildUserPrompt(items),
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: llmGradeJsonSchema(),
    },
  });
  const text = response.text;
  if (!text) throw new Error("Gemini returned no text");
  return LlmGrade.parse(JSON.parse(text));
}
