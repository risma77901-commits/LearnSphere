"use client";

import { findCompetency, type PracticeSubmit, type SimulationInteraction } from "@learnsphere/protocol/shared";
import { Engraving, PassportCard, Waves, useSignatureCheck } from "@learnsphere/ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { dropDraft, readDraft, writeDraft } from "@/lib/drafts";
import { rememberSession } from "@/lib/recent";
import type { LearningSession, PassportEntry } from "@/lib/types";
import { AgentTrace } from "./AgentTrace";
import { ExamStage } from "./ExamStage";
import { PracticeStage } from "./PracticeStage";
import { TourGuide } from "./TourGuide";
import { Working } from "./Working";

const STEPS = [
  { stage: "practice", label: "Learn and practise" },
  { stage: "assessment", label: "Transfer assessment" },
  { stage: "done", label: "Learning Passport" },
] as const;

export function LearnView({ id }: { id: string }) {
  const [s, setS] = useState<LearningSession>();
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [err, setErr] = useState<string>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [essays, setEssays] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [seen, setSeen] = useState<SimulationInteraction[]>([]);

  // Load (or reload) the session. A missing or expired session shows a message instead of crashing.
  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/session/${id}`, { cache: "no-store" });
      if (res.status === 404) return setMissing(true);
      const data = await res.json();
      if (!res.ok || !data?.activity) throw new Error(`HTTP ${res.status}`);
      setS(data);
      setErr(undefined);
    } catch {
      setErr("Could not load this lesson. Check your connection and reload the page.");
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // The assistant (public/site-actions.js) runs the same session API as the buttons.
  // It announces work in progress and changes, so this page shows them too.
  useEffect(() => {
    const onBusy = (e: Event) => setBusy((e as CustomEvent<string | null>).detail ?? undefined);
    const onUpdated = (e: Event) => {
      if ((e as CustomEvent<string>).detail === id) load();
    };
    window.addEventListener("learnsphere:busy", onBusy);
    window.addEventListener("learnsphere:session-updated", onUpdated);
    return () => {
      window.removeEventListener("learnsphere:busy", onBusy);
      window.removeEventListener("learnsphere:session-updated", onUpdated);
    };
  }, [id, load]);

  // A new lesson clears the old answers; a new exam brings back its draft, if there is one.
  const activityId = s?.activity.activityId;
  const assessmentId = s?.assessment?.assessmentId;
  useEffect(() => {
    setAnswers({});
    setSeen([]);
  }, [activityId]);
  useEffect(() => {
    setEssays(assessmentId ? readDraft(assessmentId) : {});
    setSaved(!!assessmentId);
  }, [assessmentId]);

  // The next step starts at the top of the page, not where the last button was.
  const top = useRef<HTMLDivElement>(null);
  const step = s && `${s.stage} ${activityId}`;
  const lastStep = useRef<string>(undefined);
  useEffect(() => {
    if (lastStep.current && step !== lastStep.current) {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    lastStep.current = step;
  }, [step]);

  // Keep the newest call in view.
  const trace = useRef<HTMLDivElement>(null);
  const events = s?.trace.length ?? 0;
  useEffect(() => {
    trace.current?.scrollTo({ top: trace.current.scrollHeight, behavior: "smooth" });
  }, [events, busy]);

  // The assistant's submit_practice action sends these along too.
  useEffect(() => {
    (window as unknown as { __learnsphereInteractions?: SimulationInteraction[] }).__learnsphereInteractions = seen;
  }, [seen]);

  const lesson = s && findCompetency(s.competency.id);
  const title = lesson?.short ?? s?.competency.title;
  const status = s?.passport.status;
  useEffect(() => {
    if (title && status) rememberSession({ id, title, status, at: new Date().toISOString() });
  }, [id, title, status]);

  async function post(path: string, body: unknown, pending: string) {
    setBusy(pending);
    setErr(undefined);
    try {
      const res = await fetch(`/api/session/${id}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({ error: `LearnSphere answered HTTP ${res.status} (the step may have timed out). Reload the page to see where it stands.` }));
      if (!res.ok) setErr(data.error ?? `HTTP ${res.status}`);
      const next = data.session ?? data;
      if (next?.activity) setS(next);
      return res.ok;
    } catch (e) {
      setErr(`Could not reach LearnSphere: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    } finally {
      // Never leave the buttons stuck on "busy".
      setBusy(undefined);
    }
  }

  if (missing)
    return (
      <main>
        <section className="band blue not-found">
          <Waves y={0.6} />
          <div className="wrap">
            <h1>This lesson has left the building.</h1>
            <p className="lede">Lessons are kept for 120 days, and we can’t find this one. The good news: a new one takes two clicks.</p>
            <a className="btn" href="/#lessons">
              Pick a lesson
            </a>
          </div>
        </section>
      </main>
    );
  if (!s)
    return (
      <main>
        <section className="band blue lesson-head">
          <div className="wrap">
            <p>{err ?? <Working text="Fetching your lesson" />}</p>
          </div>
        </section>
      </main>
    );

  const { activity, assessment, passport } = s;
  const at = STEPS.findIndex((x) => x.stage === s.stage);
  const submitPractice = () =>
    post(
      "practice",
      { answers: Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer })), interactions: seen },
      "OpenLab is checking your practice, then VerifyLab picks new questions",
    );
  const submitEssays = async () => {
    if (!assessment) return;
    const handedIn = assessment.scenarios.map((x) => ({ scenarioId: x.id, essay: essays[x.id].trim() }));
    if (await post("assessment", { answers: handedIn }, "VerifyLab is reading your answers. This can take half a minute")) dropDraft(assessment.assessmentId);
  };

  return (
    <main>
      <section className="band blue lesson-head">
        <Waves y={0.5} />
        <div className="wrap">
          <div className="lesson-title">
            <p>
              {lesson ? `${lesson.subject}: ${lesson.short.toLowerCase()}` : "Lesson"}
              {s.tour ? ", the quick tour" : ""}
            </p>
            <h1>{s.competency.title}</h1>
          </div>
          {lesson && <Engraving picture={lesson.picture} width={420} height={170} />}
          <ol className="steps">
            {STEPS.map((x, i) => (
              <li key={x.stage} data-done={i < at || s.stage === "done"} aria-current={i === at ? "step" : undefined}>
                {x.label}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="wrap lesson">
        <div className="lesson-main" ref={top} tabIndex={-1}>
          {s.tour && (
            <TourGuide
              session={s}
              busy={!!busy}
              filled={s.stage === "practice" ? activity.practice.every((q) => answers[q.id]) : !!assessment?.scenarios.every((x) => essays[x.id]?.trim())}
              onAnswers={setAnswers}
              onEssays={setEssays}
              onHandIn={s.stage === "practice" ? submitPractice : submitEssays}
            />
          )}
          {err && (
            <p className="problem" role="alert">
              {err.replace(/^Error: /, "")}
            </p>
          )}
          {s.stage === "practice" && passport.result && <SecondLesson passport={passport} href={`/passport/${s.id}`} />}
          {s.stage === "practice" && (
            <PracticeStage
              activity={activity}
              answers={answers}
              onAnswer={(questionId, answer) => setAnswers((all) => ({ ...all, [questionId]: answer }))}
              seen={seen}
              onSeen={(x) => setSeen((all) => [...all.filter((y) => y.state !== x.state), x])}
              busy={busy}
              onSubmit={submitPractice}
            />
          )}
          {s.stage === "assessment" && assessment && (
            <ExamStage
              activity={activity}
              practice={s.practiceResult}
              given={givenAnswers(s)}
              exam={assessment}
              essays={essays}
              saved={saved}
              onWrite={(scenarioId, essay) => {
                const next = { ...essays, [scenarioId]: essay };
                setEssays(next);
                setSaved(writeDraft(assessment.assessmentId, next));
              }}
              busy={busy}
              onSubmit={submitEssays}
            />
          )}
          {s.stage === "done" && <Done passport={passport} href={`/passport/${s.id}`} />}
        </div>

        <aside className="lesson-trace" ref={trace} aria-labelledby="trace">
          <h2 id="trace">Agent Activity Trace</h2>
          <p className="small muted">Every call between the three sites, as it happens. Open one to read what was sent.</p>
          <AgentTrace events={s.trace} pending={busy} />
        </aside>
      </div>
    </main>
  );
}

/** What the student answered in the practice, from the message that went to OpenLab. */
function givenAnswers(s: LearningSession): Record<string, string> {
  const sent = [...s.trace].reverse().find((e) => e.intent === "practice.submit")?.sent as PracticeSubmit | undefined;
  return Object.fromEntries((sent?.answers ?? []).map((a) => [a.questionId, a.answer]));
}

/** Why there is a second lesson. LearnSphere ordered it before the student saw the result. */
function SecondLesson({ passport, href }: { passport: PassportEntry; href: string }) {
  const result = passport.result!;
  return (
    <section className="part second" aria-labelledby="second">
      <h2 id="second">
        Not yet: {result.score} of {result.maxScore}, and you need {result.threshold}
      </h2>
      <p>{result.reasoning}</p>
      {result.gaps.length > 0 && (
        <ul>
          {result.gaps.map((gap) => (
            <li key={gap}>{gap}</li>
          ))}
        </ul>
      )}
      <p>
        LearnSphere has already ordered a second lesson about this from OpenLab. It is below, and nobody had to press anything. <a href={href}>See the full marking</a>
      </p>
    </section>
  );
}

function Done({ passport, href }: { passport: PassportEntry; href: string }) {
  const result = passport.result!;
  const check = useSignatureCheck(result, passport.signature, passport.provenance?.publicKey);
  return (
    <section className="part done" aria-labelledby="done">
      <h2 id="done">
        Mastered, with {result.score} of {result.maxScore}
      </h2>
      <p>VerifyLab signed the result, LearnSphere checked the signature, and your browser has just checked it once more. We like to be sure.</p>
      <PassportCard result={result} signature={passport.signature?.value ?? ""} check={check} note={result.specimen ? "Specimen issued by VerifyLab" : "Issued by VerifyLab"} />
      <div className="actions">
        <a className="btn" href={href}>
          Open your Learning Passport
        </a>
        <a className="btn quiet" href="/#lessons">
          Pick another lesson
        </a>
      </div>
    </section>
  );
}
