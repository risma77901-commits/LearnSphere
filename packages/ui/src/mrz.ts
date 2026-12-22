import { findCompetency, type AssessmentResult } from "@learnsphere/protocol/shared";

/** What the passport card prints. Any signed result has these. */
export type PassportFields = Pick<AssessmentResult, "assessmentId" | "competency" | "score" | "maxScore" | "threshold" | "status" | "issuedAt">;

const WEIGHTS = [7, 3, 1];
const value = (c: string) => (c === "<" ? 0 : /\d/.test(c) ? Number(c) : c.charCodeAt(0) - 55);

/** Check digit as on the bottom lines of a real passport (ICAO Doc 9303): weights 7, 3, 1, modulo 10. */
export function checkDigit(text: string): string {
  return String([...text].reduce((sum, c, i) => sum + value(c) * WEIGHTS[i % 3], 0) % 10);
}

const field = (text: string, length: number) => text.toUpperCase().replace(/[^A-Z0-9]/g, "<").slice(0, length).padEnd(length, "<");

/** The two 44-character lines at the bottom of the card, rebuilt from whatever the card says now. */
export function mrzLines(r: PassportFields): [string, string] {
  const title = findCompetency(r.competency.id)?.short ?? r.competency.title;
  const id = field(r.assessmentId.replace(/^asm_/, ""), 9);
  const date = r.issuedAt.slice(2, 10).replace(/-/g, "");
  const score = field(`${String(r.score).padStart(2, "0")}/${r.maxScore}`, 9);
  const body = `${id}${checkDigit(id)}LSP${date}${checkDigit(date)}${r.status === "mastered" ? "M" : "N"}${score}${checkDigit(score)}`;
  const line2 = body.padEnd(43, "<");
  return [field(`LP<VLB${title}`, 44), line2 + checkDigit(line2)];
}
