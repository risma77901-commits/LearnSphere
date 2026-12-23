"use client";

import type { PublicRubric } from "@learnsphere/protocol/shared";
import { RubricCriteria } from "@learnsphere/ui";
import { useState } from "react";

export function Rubrics({ exams }: { exams: { id: string; title: string; competency: string; rubric: PublicRubric }[] }) {
  const [open, setOpen] = useState(exams[0].id);
  const exam = exams.find((e) => e.id === open)!;
  return (
    <div className="rubrics">
      <div className="tabs" role="tablist" aria-label="Exams">
        {exams.map((e) => (
          <button key={e.id} type="button" role="tab" id={`tab-${e.id}`} aria-selected={e.id === open} aria-controls="rubric" onClick={() => setOpen(e.id)}>
            {e.title}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="rubric" aria-labelledby={`tab-${exam.id}`}>
        <h3>{exam.competency}</h3>
        <RubricCriteria criteria={exam.rubric.criteria} />
        <p>
          <b>
            {exam.rubric.threshold} of {exam.rubric.maxScore} points is Mastered.
          </b>{" "}
          An AI model gives the points, and plain code does the adding up and compares it with the pass mark.
        </p>
      </div>
    </div>
  );
}
