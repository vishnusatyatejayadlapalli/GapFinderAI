"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SAMPLE_NOTES, SAMPLE_TITLE } from "@/lib/sample";
import type { Grade, Passage, Question, Report } from "@/lib/types";
import { saveStudySession } from "@/lib/progress";
import { saveDocument } from "@/lib/documents";

type Phase = "edit" | "indexing" | "writing" | "quiz" | "grading" | "report";

const STEPS = [
  { id: "edit", label: "Notes", detail: "What you studied" },
  { id: "quiz", label: "Check", detail: "Short answers" },
  { id: "report", label: "Gaps", detail: "Cited from your notes" },
] as const;

async function readError(response: Response) {
  const data = (await response.json().catch(() => null)) as { error?: string } | null;

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data ?? {};
}

export function GapFinder() {
  const [phase, setPhase] = useState<Phase>("edit");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [passages, setPassages] = useState<Passage[]>([]);
  const [embeddingModel, setEmbeddingModel] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sourceIds, setSourceIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [showIndex, setShowIndex] = useState(false);
  const [openEvidence, setOpenEvidence] = useState<string | null>(null);
  const [teachingId, setTeachingId] = useState<string | null>(null);
  const [lessons, setLessons] = useState<Record<string, string>>({});

  const activeStep =
    phase === "report" || phase === "grading"
      ? "report"
      : phase === "quiz" || phase === "writing"
        ? "quiz"
        : "edit";

  const busy =
    phase === "indexing" ||
    phase === "writing" ||
    phase === "grading" ||
    teachingId !== null;

  const status = useMemo(() => {
    if (phase === "indexing") {
      return "Splitting your notes into passages and embedding each one.";
    }

    if (phase === "writing") {
      return "Picking a spread of passages, then writing one question from each.";
    }

    if (phase === "grading") {
      return "Retrieving the passages behind each question and grading only against those.";
    }

    return "";
  }, [phase]);

  function reset() {
    setPhase("edit");
    setPassages([]);
    setQuestions([]);
    setAnswers({});
    setReport(null);
    setError("");
    setShowIndex(false);
    setLessons({});
    setTeachingId(null);
    setSourceIds([]);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;

    const text = await file.text();

    setNotes(text.slice(0, 24_000));

    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, ""));
    }
  }

  async function buildCheck() {
    setError("");
    setReport(null);
    setPhase("indexing");

    try {
      const ingestResponse = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: notes }),
      });

      const ingested = (await readError(ingestResponse)) as {
        passages: Passage[];
        embeddingModel: string;
      };

      // Save the original study material after ingestion succeeds.
      // Storage errors should not interrupt the AI assessment workflow.
      try {
        saveDocument({
          title: title.trim() || "Untitled notes",
          fileName: title.trim() || "Pasted notes",
          fileType: "text",
          extractedText: notes,
        });
      } catch (storageError) {
        console.error("Could not save study material:", storageError);
      }

      setPassages(ingested.passages);
      setEmbeddingModel(ingested.embeddingModel);

      setPhase("writing");

      const quizResponse = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passages: ingested.passages }),
      });

      const quiz = (await readError(quizResponse)) as {
        questions: Question[];
        sourceIds: string[];
      };

      setQuestions(quiz.questions);
      setSourceIds(quiz.sourceIds);

      setAnswers(
        Object.fromEntries(
          quiz.questions.map((question) => [question.id, ""])
        )
      );

      setPhase("quiz");
    } catch (err) {
      setPhase("edit");

      setError(
        err instanceof Error
          ? err.message
          : "Could not build the check."
      );
    }
  }

  async function grade() {
    setError("");
    setPhase("grading");

    try {
      const response = await fetch("/api/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passages,
          questions: questions.map((question) => ({
            ...question,
            answer: answers[question.id] ?? "",
          })),
        }),
      });

      const data = (await readError(response)) as Report;

      saveStudySession({
        id: crypto.randomUUID(),
        title: title.trim() || "Untitled notes",
        date: new Date().toISOString(),
        mastery: data.mastery,
        totalQuestions: data.results.length,
        solid: data.results.filter(
          (item) => item.verdict === "solid"
        ).length,
        partial: data.results.filter(
          (item) => item.verdict === "partial"
        ).length,
        gaps: data.results.filter(
          (item) => item.verdict === "gap"
        ).length,
        topics: [
          ...new Set(
            data.results
              .map((item) => item.topic)
              .filter(Boolean)
          ),
        ],
      });

      setReport(data);
      setPhase("report");
    } catch (err) {
      setPhase("quiz");

      setError(
        err instanceof Error
          ? err.message
          : "Could not grade the answers."
      );
    }
  }

  async function reteach(gradeItem: Grade) {
    setError("");
    setTeachingId(gradeItem.questionId);

    setLessons((current) => ({
      ...current,
      [gradeItem.questionId]: "",
    }));

    try {
      const response = await fetch("/api/reteach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passages,
          question: gradeItem.prompt,
          gap: gradeItem.gap,
          topic: gradeItem.topic,
        }),
      });

      if (!response.ok) {
        await readError(response);
        return;
      }

      if (!response.body) {
        throw new Error("The reteach stream was empty.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let text = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        text += decoder.decode(value, { stream: true });

        setLessons((current) => ({
          ...current,
          [gradeItem.questionId]: text,
        }));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reteach that gap."
      );
    } finally {
      setTeachingId(null);
    }
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-7xl gap-6 bg-[#091820] px-4 py-6 text-white sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:py-10">

      {/* Sidebar */}
      <aside className="rounded-2xl border border-white/10 bg-[#0D2029] p-5 lg:sticky lg:top-8 lg:self-start">

        <p className="font-serif text-2xl tracking-tight text-white">
          GapFinder
        </p>

        <p className="mt-2 text-sm leading-5 text-slate-400">
          A check against your notes, not against the model&apos;s outside knowledge.
        </p>

        <ol className="mt-6 flex gap-3 lg:flex-col">
          {STEPS.map((step, index) => {
            const on = step.id === activeStep;

            const done =
              (step.id === "edit" && activeStep !== "edit") ||
              (step.id === "quiz" && activeStep === "report");

            return (
              <li key={step.id} className="flex items-start gap-3">
                <span
                  className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs ${
                    on
                      ? "bg-emerald-500 text-[#071820]"
                      : done
                        ? "bg-emerald-500 text-[#071820]"
                        : "bg-white/10 text-slate-400"
                  }`}
                >
                  {index + 1}
                </span>

                <span>
                  <span className="block text-sm font-medium">
                    {step.label}
                  </span>

                  <span className="hidden text-xs text-slate-400 lg:block">
                    {step.detail}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

        <Link
          href="/"
          className="mt-8 block rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300 transition hover:border-emerald-400/40 hover:text-emerald-300"
        >
          ← Back to dashboard
        </Link>
      </aside>

      {/* Main content */}
      <main className="min-w-0">

        {error ? (
          <p
            className="mb-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {phase === "edit" || phase === "indexing" ? (
          <NotesStep
            title={title}
            notes={notes}
            busy={phase === "indexing"}
            status={status}
            onTitle={setTitle}
            onNotes={setNotes}
            onFile={onFile}
            onSample={() => {
              setTitle(SAMPLE_TITLE);
              setNotes(SAMPLE_NOTES);
              setError("");
            }}
            onSubmit={buildCheck}
          />
        ) : null}

        {phase === "writing" ||
        phase === "quiz" ||
        phase === "grading" ? (
          <QuizStep
            title={title}
            phase={phase}
            status={status}
            passages={passages}
            questions={questions}
            sourceIds={sourceIds}
            answers={answers}
            showIndex={showIndex}
            onToggleIndex={() =>
              setShowIndex((value) => !value)
            }
            onAnswer={(id, value) =>
              setAnswers((current) => ({
                ...current,
                [id]: value,
              }))
            }
            onSubmit={grade}
            onBack={reset}
          />
        ) : null}

        {phase === "report" && report ? (
          <ReportStep
            title={title}
            report={report}
            embeddingModel={embeddingModel}
            passages={passages}
            showIndex={showIndex}
            openEvidence={openEvidence}
            lessons={lessons}
            teachingId={teachingId}
            onToggleIndex={() =>
              setShowIndex((value) => !value)
            }
            onToggleEvidence={(id) =>
              setOpenEvidence((current) =>
                current === id ? null : id
              )
            }
            onReteach={reteach}
            onRestart={reset}
            busy={busy}
          />
        ) : null}
      </main>
    </div>
  );
}

function NotesStep({
  title,
  notes,
  busy,
  status,
  onTitle,
  onNotes,
  onFile,
  onSample,
  onSubmit,
}: {
  title: string;
  notes: string;
  busy: boolean;
  status: string;
  onTitle: (value: string) => void;
  onNotes: (value: string) => void;
  onFile: (file: File | undefined) => void;
  onSample: () => void;
  onSubmit: () => void;
}) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[#102A35] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.15)] sm:p-8">

      <p className="text-xs font-medium tracking-[0.16em] text-emerald-300 uppercase">
        Study check
      </p>

      <h1 className="mt-3 max-w-xl font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">
        Find the parts you read but did not learn.
      </h1>

      <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">
        Paste a lecture, a chapter summary, or your own notes. GapFinder indexes
        them, asks short questions from different parts of the material, and
        grades you using only the passages it retrieves.
      </p>

      <label className="mt-8 block text-sm font-medium" htmlFor="title">
        Topic
      </label>

      <input
        id="title"
        value={title}
        onChange={(event) => onTitle(event.target.value)}
        placeholder="Cellular respiration, week 4"
        className="mt-2 w-full rounded-2xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        disabled={busy}
      />

      <div className="mt-5 flex items-center justify-between gap-3">
        <label className="text-sm font-medium" htmlFor="notes">
          Notes
        </label>

        <span className="text-xs text-slate-400">
          {notes.trim().length.toLocaleString()} characters
        </span>
      </div>

      <textarea
        id="notes"
        value={notes}
        onChange={(event) => onNotes(event.target.value)}
        placeholder="Paste the material you want to be tested on. Headings help, but plain paragraphs work too."
        className="mt-2 min-h-72 w-full resize-y rounded-2xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm leading-6 text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        disabled={busy}
      />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded-xl border border-white/10 bg-[#193C45] px-4 py-2 text-sm text-slate-200 transition hover:border-emerald-400/40">
          Upload .txt or .md

          <input
            type="file"
            accept=".txt,.md,text/plain,text/markdown"
            className="sr-only"
            disabled={busy}
            onChange={(event) =>
              onFile(event.target.files?.[0])
            }
          />
        </label>

        <button
          type="button"
          onClick={onSample}
          disabled={busy}
          className="text-sm text-slate-400 underline-offset-4 transition hover:text-emerald-300 hover:underline"
        >
          Load sample notes
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onSubmit}
          disabled={busy || notes.trim().length < 400}
          className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Indexing notes…" : "Check what I know"}
        </button>

        {status ? (
          <p className="text-sm text-slate-400">{status}</p>
        ) : (
          <p className="text-sm text-slate-400">At least 400 characters.</p>
        )}
      </div>
    </section>
  );
}

function QuizStep({
  title,
  phase,
  status,
  passages,
  questions,
  sourceIds,
  answers,
  showIndex,
  onToggleIndex,
  onAnswer,
  onSubmit,
  onBack,
}: {
  title: string;
  phase: Phase;
  status: string;
  passages: Passage[];
  questions: Question[];
  sourceIds: string[];
  answers: Record<string, string>;
  showIndex: boolean;
  onToggleIndex: () => void;
  onAnswer: (id: string, value: string) => void;
  onSubmit: () => void;
  onBack: () => void;
}) {
  const writing = phase === "writing" || questions.length === 0;

  return (
    <section>
      <div className="rounded-[28px] border border-white/10 bg-[#102A35] p-5 sm:p-8">

        <p className="text-xs font-medium tracking-[0.16em] text-emerald-300 uppercase">
          {title || "Untitled notes"}
        </p>

        <h1 className="mt-2 font-serif text-4xl tracking-tight">
          Answer from memory.
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
          {writing
            ? status
            : `${questions.length} questions from different parts of your notes (${passages.length} passages indexed). One section cannot write the whole check. Drawn from ${sourceIds.join(", ")}.`}
        </p>

        {!writing ? (
          <button
            type="button"
            onClick={onToggleIndex}
            className="mt-4 text-sm text-emerald-300 underline-offset-4 hover:underline"
          >
            {showIndex ? "Hide indexed passages" : "Show indexed passages"}
          </button>
        ) : null}
      </div>

      {showIndex ? (
        <IndexList passages={passages} highlight={sourceIds} />
      ) : null}

      {writing ? (
        <p className="mt-6 text-sm text-slate-400">
          Writing questions from the retrieved spread…
        </p>
      ) : (
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          {questions.map((question, index) => (
            <article
              key={question.id}
              className="rounded-[24px] border border-white/10 bg-[#102A35] p-5 transition hover:border-emerald-400/20"
            >
              <p className="text-xs font-medium tracking-wide text-emerald-300 uppercase">
                {index + 1} · {question.topic}
              </p>

              <h2 className="mt-2 font-serif text-2xl leading-snug">
                {question.prompt}
              </h2>

              <label className="sr-only" htmlFor={question.id}>
                Answer for {question.topic}
              </label>

              <textarea
                id={question.id}
                value={answers[question.id] ?? ""}
                onChange={(event) =>
                  onAnswer(question.id, event.target.value)
                }
                placeholder="Write what you remember. Partial answers still show a useful gap."
                className="mt-4 min-h-28 w-full resize-y rounded-2xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm leading-6 text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                disabled={phase === "grading"}
              />
            </article>
          ))}

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={phase === "grading"}
              className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400 disabled:opacity-40"
            >
              {phase === "grading"
                ? "Retrieving and grading…"
                : "Show my gaps"}
            </button>

            <button
              type="button"
              onClick={onBack}
              disabled={phase === "grading"}
              className="text-sm text-slate-400 transition hover:text-emerald-300"
            >
              Start over
            </button>

            {phase === "grading" ? (
              <p className="text-sm text-slate-400">{status}</p>
            ) : null}
          </div>
        </form>
      )}
    </section>
  );
}

function ReportStep({
  title,
  report,
  embeddingModel,
  passages,
  showIndex,
  openEvidence,
  lessons,
  teachingId,
  onToggleIndex,
  onToggleEvidence,
  onReteach,
  onRestart,
  busy,
}: {
  title: string;
  report: Report;
  embeddingModel: string;
  passages: Passage[];
  showIndex: boolean;
  openEvidence: string | null;
  lessons: Record<string, string>;
  teachingId: string | null;
  onToggleIndex: () => void;
  onToggleEvidence: (id: string) => void;
  onReteach: (grade: Grade) => void;
  onRestart: () => void;
  busy: boolean;
}) {
  const counts = {
    solid: report.results.filter((item) => item.verdict === "solid").length,
    partial: report.results.filter((item) => item.verdict === "partial").length,
    gap: report.results.filter((item) => item.verdict === "gap").length,
  };

  return (
    <section className="space-y-4">

      {/* Mastery summary */}
      <div className="rounded-[28px] border border-white/10 bg-[#102A35] p-5 sm:flex sm:items-center sm:gap-8 sm:p-8">
        <MasteryRing value={report.mastery} />

        <div className="mt-5 min-w-0 sm:mt-0">
          <p className="text-xs font-medium tracking-[0.16em] text-emerald-300 uppercase">
            {title || "Your notes"}
          </p>

          <h1 className="mt-2 font-serif text-4xl tracking-tight">
            What the notes say you still owe.
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            {report.summary}
          </p>

          <p className="mt-3 text-xs text-slate-400">
            {counts.solid} solid · {counts.partial} partial · {counts.gap} gaps
          </p>

          <details className="mt-4 text-sm leading-6 text-slate-400">
            <summary className="cursor-pointer text-white hover:text-emerald-300">
              How this was graded
            </summary>

            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>
                Your notes were split into {passages.length} passages and
                embedded with {embeddingModel || "your configured embedding model"}.
              </li>
              <li>
                Questions came from a diverse subset, so similar passages did
                not crowd out the rest.
              </li>
              <li>
                Each question was embedded and matched with cosine similarity
                plus overlap on exact terms.
              </li>
              <li>
                The grade uses only those retrieved passages. A quote is kept
                only if it appears in the passage.
              </li>
            </ol>
          </details>

          <button
            type="button"
            onClick={onToggleIndex}
            className="mt-3 text-sm text-emerald-300 underline-offset-4 hover:underline"
          >
            {showIndex
              ? "Hide indexed passages"
              : `Indexed passages (${passages.length})`}
          </button>
        </div>
      </div>

      {showIndex ? (
        <IndexList
          passages={passages}
          highlight={report.results.map((item) => item.quotePassageId)}
        />
      ) : null}

      {/* Restudy plan */}
      {report.plan.length ? (
        <div className="rounded-[24px] border border-white/10 bg-[#102A35] p-5">
          <h2 className="font-serif text-2xl">Restudy in this order</h2>

          <ol className="mt-4 space-y-4">
            {report.plan.map((item, index) => (
              <li
                key={`${item.passageId}-${index}`}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-3"
              >
                <span className="font-serif text-xl text-emerald-300">
                  {index + 1}
                </span>

                <div>
                  <p className="font-medium">
                    {item.topic}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      · reopen {item.passageId}
                    </span>
                  </p>

                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    {item.why}
                  </p>

                  <p className="mt-1 text-sm leading-6">
                    {item.action}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {/* Individual results */}
      {report.results.map((item) => (
        <article
          key={item.questionId}
          className="rounded-[24px] border border-white/10 bg-[#102A35] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium tracking-wide text-emerald-300 uppercase">
              {item.topic}
            </p>

            <Verdict score={item.score} verdict={item.verdict} />
          </div>

          <h2 className="mt-2 font-serif text-2xl leading-snug">
            {item.prompt}
          </h2>

          <p className="mt-4 text-sm leading-6 text-slate-200">
            {item.gap}
          </p>

          {item.knew ? (
            <p className="mt-2 text-sm leading-6 text-slate-400">
              You had this: {item.knew}
            </p>
          ) : null}

          {item.missing.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-300">
              {item.missing.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          ) : null}

          <blockquote className="mt-4 border-l-2 border-emerald-400 pl-4 text-sm leading-6 text-slate-200">
            <p>{item.quote}</p>

            <footer className="mt-2 text-xs text-slate-400">
              Quoted from {item.quotePassageId} in your notes
            </footer>
          </blockquote>

          <div className="mt-4 flex flex-wrap gap-4">
            <button
              type="button"
              className="text-sm text-emerald-300 underline-offset-4 hover:underline"
              onClick={() => onToggleEvidence(item.questionId)}
            >
              {openEvidence === item.questionId
                ? "Hide retrieval"
                : "Show retrieval"}
            </button>

            <button
              type="button"
              className="text-sm text-emerald-300 underline-offset-4 hover:underline disabled:opacity-40"
              disabled={busy}
              onClick={() => onReteach(item)}
            >
              {teachingId === item.questionId
                ? "Reteaching…"
                : "Reteach from my notes"}
            </button>
          </div>

          {openEvidence === item.questionId ? (
            <div className="mt-4 space-y-3">
              {item.evidence.map((passage) => (
                <div
                  key={passage.id}
                  className="rounded-2xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm"
                >
                  <p className="text-xs text-slate-400">
                    {passage.id} · hybrid {passage.score.toFixed(2)} · cosine{" "}
                    {passage.cosine.toFixed(2)} · lexical{" "}
                    {passage.lexical.toFixed(2)}
                  </p>

                  <p className="mt-2 leading-6 text-slate-200">
                    {passage.text}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          {lessons[item.questionId] ? (
            <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm leading-6 text-emerald-100">
              {lessons[item.questionId]}
            </div>
          ) : null}
        </article>
      ))}

      <button
        type="button"
        onClick={onRestart}
        className="rounded-xl border border-white/10 bg-[#102A35] px-5 py-3 text-sm text-slate-200 transition hover:border-emerald-400/40 hover:text-emerald-300"
      >
        Check a different set of notes
      </button>
    </section>
  );
}

function IndexList({
  passages,
  highlight,
}: {
  passages: Passage[];
  highlight: string[];
}) {
  const marked = new Set(highlight);

  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {passages.map((passage) => (
        <article
          key={passage.id}
          className={`rounded-2xl border bg-[#102A35] p-4 text-sm leading-6 ${
            marked.has(passage.id)
              ? "border-emerald-400"
              : "border-white/10"
          }`}
        >
          <p className="text-xs font-medium text-slate-400">
            {passage.id}
            {marked.has(passage.id) ? " · used in this check" : ""} ·{" "}
            {passage.embedding.length} dims
          </p>

          <p className="mt-2 line-clamp-4 text-slate-200">
            {passage.text}
          </p>
        </article>
      ))}
    </div>
  );
}

function MasteryRing({ value }: { value: number }) {
  return (
    <div
      className="grid h-28 w-28 shrink-0 place-items-center rounded-full"
      style={{
        background: `conic-gradient(#10b981 ${value * 3.6}deg, #193C45 0deg)`,
      }}
      aria-label={`Mastery ${value} out of 100`}
    >
      <div className="grid h-[5.25rem] w-[5.25rem] place-items-center rounded-full bg-[#102A35]">
        <span className="font-serif text-3xl text-white">{value}</span>
      </div>
    </div>
  );
}

function Verdict({
  score,
  verdict,
}: {
  score: number;
  verdict: Grade["verdict"];
}) {
  const styles = {
    solid: "border border-emerald-400/20 bg-emerald-500/15 text-emerald-300",
    partial: "border border-amber-400/20 bg-amber-500/15 text-amber-300",
    gap: "border border-rose-400/20 bg-rose-500/15 text-rose-300",
  } as const;

  const label =
    verdict === "solid"
      ? "Solid"
      : verdict === "partial"
        ? "Partial"
        : "Gap";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${styles[verdict]}`}>
      {label} · {score}
    </span>
  );
}