"use client";

import { useState, type ReactNode } from "react";
import { TOUR_ESSAYS } from "@/lib/tour";
import type { LearningSession } from "@/lib/types";

/**
 * Walks a visitor through a session in a minute. The agents, the calls and the signatures are
 * the real ones; only the answers are prepared. Practice answers are picked at random, because
 * LearnSphere has no answer key to pick from.
 */
export function TourGuide({
  session,
  filled,
  busy,
  onAnswers,
  onEssays,
  onHandIn,
}: {
  session: LearningSession;
  /** Every question on the page has an answer, so it can be handed in. */
  filled: boolean;
  busy: boolean;
  onAnswers: (answers: Record<string, string>) => void;
  onEssays: (essays: Record<string, string>) => void;
  onHandIn: () => void;
}) {
  const { stage, activity, assessment } = session;
  const [guessed, setGuessed] = useState<string>();
  const [student, setStudent] = useState<"weak" | "strong">();

  if (stage === "done") {
    return (
      <Bar text="End of the tour. The Passport is signed for real, and it says that this was a specimen exam. The signature covers that part too.">
        <a className="btn small" href={`/passport/${session.id}`}>
          Open the Passport
        </a>
      </Bar>
    );
  }

  if (stage === "assessment") {
    const write = (kind: "weak" | "strong") => {
      setStudent(kind);
      onEssays(Object.fromEntries((assessment?.scenarios ?? []).map((s) => [s.id, TOUR_ESSAYS[s.id]?.[kind] ?? ""])));
    };
    return (
      <Bar text="Exam time. Which student are you today?">
        <button type="button" className="btn small quiet" aria-pressed={filled && student === "weak"} disabled={busy} onClick={() => write("weak")}>
          Skimmed it on the bus
        </button>
        <button type="button" className="btn small quiet" aria-pressed={filled && student === "strong"} disabled={busy} onClick={() => write("strong")}>
          Actually got it
        </button>
        {filled && (
          <button type="button" className="btn small" disabled={busy} onClick={onHandIn}>
            Hand in to VerifyLab
          </button>
        )}
      </Bar>
    );
  }

  if (filled) {
    return (
      <Bar text={guessed === activity.activityId ? "Picked at random: LearnSphere doesn’t know the right answers either. Only OpenLab does." : "All answered."}>
        <button type="button" className="btn small" disabled={busy} onClick={onHandIn}>
          Hand in to OpenLab
        </button>
      </Bar>
    );
  }
  return (
    <Bar
      text={
        activity.level === "remedial"
          ? "That wasn’t enough, so LearnSphere ordered a second lesson by itself. Look for the dark box in the trace."
          : "This is the tour, so nobody expects you to study. The simulation is worth a minute, though."
      }
    >
      <button
        type="button"
        className="btn small"
        onClick={() => {
          setGuessed(activity.activityId);
          onAnswers(Object.fromEntries(activity.practice.map((q) => [q.id, q.choices?.[Math.floor(Math.random() * q.choices.length)] ?? "No idea"])));
        }}
      >
        Fill in the practice for me
      </button>
    </Bar>
  );
}

function Bar({ text, children }: { text: string; children: ReactNode }) {
  return (
    <aside className="tour" aria-label="Tour">
      <p>{text}</p>
      <div className="actions">{children}</div>
    </aside>
  );
}
