import { GoogleGenAI } from "@google/genai";
import { buildUserPrompt, LlmGrade, llmGradeJsonSchema, SYSTEM_PROMPT, type EssayToGrade } from "../grading-prompt";

/** Model Flash yang punya free tier di Google AI Studio. Bisa diganti via env. */
export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
let client: GoogleGenAI | undefined;

/** Gratis (free tier Google AI Studio). Butuh GEMINI_API_KEY. */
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
  if (!text) throw new Error("Gemini tidak mengembalikan teks");
  return LlmGrade.parse(JSON.parse(text));
}
