import { createStore } from "@learnsphere/protocol";
import type { LearningSession, TraceEvent } from "./types";

/** Learning sessions + Passport (Upstash Redis when online, memory when local). */
const sessions = createStore<LearningSession>("learnsphere:session");

export const getSession = (id: string) => sessions.get(id);
export const saveSession = (s: LearningSession) => sessions.set(s.id, s);

export function addTrace(s: LearningSession, e: Omit<TraceEvent, "id" | "at">) {
  s.trace.push({ id: s.trace.length + 1, at: new Date().toISOString(), ...e });
}
