"use client";

import { ESSAY_MAX_LENGTH, type ActivityResponse, type PracticeResult, type ScenarioResponse } from "@learnsphere/protocol/shared";
import { AgentMark, RubricCriteria } from "@learnsphere/ui";
import { Working } from "./Working";

const COUNT = ["No", "One", "Two"];

/** OpenLab's verdict on the practice, then VerifyLab's questions about something new. */
export function ExamStage({
  activity,
  practice,
  given,
  exam,
  essays,
  onWrite,
  saved,
  busy,
  onSubmit,
}: {
  activity: ActivityResponse;
  practice?: PracticeResult;
  /** The student's practice answers, by question. */
  given: Record<string, string>;
  exam: ScenarioResponse;
  essays: Record<string, string>;
  onWrite: (scenarioId: string, essay: string) => void;
  /** The draft is stored in this browser. */
  saved: boolean;
  busy?: string;
  onSubmit: () => void;
}) {
  const missing = exam.scenarios.some((s) => !essays[s.id]?.trim());
  const one = exam.scenarios.length === 1;
  return (
    <>
      {practice && (
        <section className="part" data-site="openlab" aria-labelledby="practice-result">
          <div className="part-head">
            <h2 id="practice-result">
              Practice: {practice.correct} of {practice.total} right
            </h2>
            <span className="by openlab">
              <AgentMark agent="openlab" size={22} /> Checked by OpenLab
            </span>
          </div>
          <ul className="checked">
            {practice.feedback.map((f) => (
              <li key={f.questionId} data-ok={f.correct}>
                <b>
                  <span className="sr-only">{f.correct ? "Right: " : "Wrong: "}</span>
                  {activity.practice.find((q) => q.id === f.questionId)?.prompt ?? f.questionId}
                </b>
                {given[f.questionId] && <span className="given">You said: {given[f.questionId]}</span>}
                {f.note}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="part" data-site="verifylab" aria-labelledby="exam">
        <div className="part-head">
          <h2 id="exam">Transfer assessment</h2>
          <span className="by verifylab">
            <AgentMark agent="verifylab" size={22} /> Set and graded by VerifyLab
          </span>
        </div>
        <p>
          {COUNT[exam.scenarios.length]} {one ? "situation" : "situations"} you haven’t seen, to find out if the idea travels. Explain what is going on in your own words. A few clear sentences are plenty.
        </p>
        {exam.rubric && (
          <details className="marking" open>
            <summary>
              What VerifyLab looks for: {exam.rubric.maxScore} points, {exam.rubric.threshold} to pass
            </summary>
            <RubricCriteria criteria={exam.rubric.criteria} />
          </details>
        )}
        {exam.scenarios.map((s) => {
          const length = essays[s.id]?.length ?? 0;
          return (
            <div key={s.id} className="scenario">
              <p>{s.context}</p>
              <label htmlFor={s.id}>{s.question}</label>
              <textarea id={s.id} rows={7} maxLength={ESSAY_MAX_LENGTH} value={essays[s.id] ?? ""} onChange={(e) => onWrite(s.id, e.target.value)} placeholder="Because…" />
              <p className="small muted">
                {length > ESSAY_MAX_LENGTH * 0.8 ? `${ESSAY_MAX_LENGTH - length} characters left. ` : ""}
                {saved && length > 0 ? "Saved in this browser as you type." : ""}&nbsp;
              </p>
            </div>
          );
        })}
        <div className="actions hand-in">
          <button type="button" className="btn" disabled={!!busy || missing} onClick={onSubmit}>
            Hand in to VerifyLab
          </button>
          {missing && !busy && <span className="muted">{one ? "Your answer is still empty" : "Both answers need a few words"}</span>}
          <Working text={busy} />
        </div>
      </section>
    </>
  );
}
