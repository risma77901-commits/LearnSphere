import type { SignedAssessmentResult } from "./schemas";
import { fromBase64 } from "./verify";

const PREFIX = "#passport=";

/**
 * Link that opens a passport on VerifyLab's checking desk. The passport travels in the part
 * after the #, which browsers don't send, so not even VerifyLab's server sees it.
 */
export function passportLink(verifylabUrl: string, { result, signature }: Pick<SignedAssessmentResult, "result" | "signature">): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ result, signature }));
  const base64 = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
  return `${verifylabUrl}/${PREFIX}${base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

/** The passport file text inside such a link, or undefined when there is none. */
export function readPassportLink(hash: string): string | undefined {
  if (!hash.startsWith(PREFIX)) return undefined;
  try {
    const bytes = fromBase64(hash.slice(PREFIX.length).replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.stringify(JSON.parse(new TextDecoder().decode(bytes)), null, 2);
  } catch {
    return undefined; // Cut off or edited on the way: the desk keeps its sample.
  }
}
