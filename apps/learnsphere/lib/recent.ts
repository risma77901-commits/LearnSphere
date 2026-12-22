/** Sessions opened in this browser. Kept here only; the server has no list and knows no names. */
export interface RecentSession {
  id: string;
  title: string;
  status: "in_progress" | "mastered" | "not_mastered";
  at: string;
}

const KEY = "learnsphere:recent";

export function readRecent(): RecentSession[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((r) => typeof r?.id === "string" && typeof r?.title === "string") : [];
  } catch {
    return []; // Storage can be switched off or hold something else.
  }
}

export function rememberSession(session: RecentSession) {
  try {
    localStorage.setItem(KEY, JSON.stringify([session, ...readRecent().filter((r) => r.id !== session.id)].slice(0, 6)));
  } catch {
    // Storage is full or switched off: the page works without it.
  }
}
