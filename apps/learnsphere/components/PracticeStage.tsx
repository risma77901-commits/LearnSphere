"use client";

import type { ActivityResponse, SimulationInteraction } from "@learnsphere/protocol/shared";
import { AgentMark } from "@learnsphere/ui";
import { Markdown } from "./Markdown";
import { Simulation } from "./Simulation";
import { Working } from "./Working";

/** OpenLab's lesson: play with the simulation, read the key ideas, answer the practice questions. */
export function PracticeStage({
  activity,
  answers,
  onAnswer,
  seen,
  onSeen,
  busy,
  onSubmit,
}: {
  activity: ActivityResponse;
  answers: Record<string, string>;
  onAnswer: (questionId: string, answer: string) => void;
  seen: SimulationInteraction[];
  onSeen: (interaction: SimulationInteraction) => void;
  busy?: string;
  onSubmit: () => void;
}) {
  const left = activity.practice.filter((q) => !answers[q.id]).length;
  return (
    <>
      <Simulation title={activity.level === "remedial" ? "Back to the lab" : "Try it first"} simulation={activity.simulation} seen={seen} onSeen={onSeen} />

      <section className="part" data-site="openlab" aria-labelledby="ideas">
        <div className="part-head">
          <h2 id="ideas">{activity.title}</h2>
        </div>
        <Markdown source={activity.material} />
      </section>

      <section className="part" data-site="openlab" id="practice" aria-labelledby="practice-title">
        <div className="part-head">
          <h2 id="practice-title">Practice</h2>
          <span className="by openlab">
            <AgentMark agent="openlab" size={22} /> Checked by OpenLab
          </span>
        </div>
        <p>LearnSphere doesn’t have the answers to these, so there is no point in asking it nicely.</p>
        {activity.practice.map((q) => (
          <fieldset key={q.id} className="question">
            <legend>{q.prompt}</legend>
            {q.choices?.map((choice) => (
              <label key={choice}>
                <input type="radio" name={q.id} checked={answers[q.id] === choice} onChange={() => onAnswer(q.id, choice)} /> {choice}
              </label>
            ))}
          </fieldset>
        ))}
        <div className="actions hand-in">
          <button type="button" className="btn" disabled={!!busy || left > 0} onClick={onSubmit}>
            Hand in to OpenLab
          </button>
          {left > 0 && !busy && <span className="muted">{left === 1 ? "One question to go" : `${left} questions to go`}</span>}
          <Working text={busy} />
        </div>
      </section>
    </>
  );
}
