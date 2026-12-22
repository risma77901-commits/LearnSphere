/** Exam answers in progress. They stay in this browser until the student hands them in. */
const key = (assessmentId: string) => `learnsphere:draft:${assessmentId}`;

export function readDraft(assessmentId: string): Record<string, string> {
  try {
    const draft: unknown = JSON.parse(localStorage.getItem(key(assessmentId)) ?? "{}");
    return draft && typeof draft === "object" ? Object.fromEntries(Object.entries(draft).filter(([, text]) => typeof text === "string")) : {};
  } catch {
    return {}; // Storage can be switched off or hold something else.
  }
}

/** Saves the draft, and says whether that worked. */
export function writeDraft(assessmentId: string, essays: Record<string, string>): boolean {
  try {
    localStorage.setItem(key(assessmentId), JSON.stringify(essays));
    return true;
  } catch {
    return false;
  }
}

export function dropDraft(assessmentId: string) {
  try {
    localStorage.removeItem(key(assessmentId));
  } catch {
    // Nothing was saved, so there is nothing to remove.
  }
}
