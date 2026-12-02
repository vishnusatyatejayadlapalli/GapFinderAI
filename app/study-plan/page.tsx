
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppSidebar } from "@/components/app-sidebar";
import {
  getStudySessions,
  type StudySession,
} from "@/lib/progress";

export default function StudyPlanPage() {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [completedTasks, setCompletedTasks] = useState<string[]>([]);

  useEffect(() => {
    setSessions(getStudySessions());

    try {
      const saved = localStorage.getItem("gapfinder-completed-tasks");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCompletedTasks(parsed.filter(
            (item): item is string => typeof item === "string"
          ));
        }
      }
    } catch {
      setCompletedTasks([]);
    }
  }, []);

  const plan = useMemo(() => {
    const topicScores = new Map<
      string,
      { scoreTotal: number; appearances: number }
    >();

    sessions.forEach((session) => {
      session.topics.forEach((topic) => {
        const current = topicScores.get(topic) ?? {
          scoreTotal: 0,
          appearances: 0,
        };

        current.scoreTotal += session.mastery;
        current.appearances += 1;
        topicScores.set(topic, current);
      });
    });

    const priorities = [...topicScores.entries()]
      .map(([topic, data]) => ({
        topic,
        mastery: Math.round(data.scoreTotal / data.appearances),
        appearances: data.appearances,
      }))
      .sort((a, b) => a.mastery - b.mastery);

    return priorities.map((item, index) => ({
      ...item,
      id: `revision-${item.topic}`,
      day: index + 1,
      priority:
        item.mastery < 40
          ? "High"
          : item.mastery < 70
            ? "Medium"
            : "Low",
      activity:
        item.mastery < 40
          ? "Relearn the concept and review your notes"
          : item.mastery < 70
            ? "Revise important points and practise questions"
            : "Review briefly and solve advanced questions",
      duration: item.mastery < 40 ? "40 min" : "25 min",
    }));
  }, [sessions]);

  function toggleTask(id: string) {
    setCompletedTasks((current) => {
      const updated = current.includes(id)
        ? current.filter((task) => task !== id)
        : [...current, id];

      localStorage.setItem(
        "gapfinder-completed-tasks",
        JSON.stringify(updated)
      );

      return updated;
    });
  }

  const completedCount = plan.filter((task) =>
    completedTasks.includes(task.id)
  ).length;

  const progress = plan.length
    ? Math.round((completedCount / plan.length) * 100)
    : 0;

  const highPriority = plan.filter(
    (task) => task.priority === "High"
  ).length;

  return (
    <main className="min-h-screen bg-[#091820] text-white">
      <div className="flex min-h-screen">
        <AppSidebar />

        <section className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
          <div className="mx-auto max-w-6xl">

            {/* Header */}
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-emerald-300">
                  PERSONALIZED REVISION
                </p>

                <h1 className="mt-2 text-3xl font-bold">
                  My Study Plan
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  A revision roadmap based on your assessment performance.
                </p>
              </div>

              <Link
                href="/study"
                className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400"
              >
                Start studying →
              </Link>
            </header>

            {/* Progress banner */}
            <section className="mt-8 rounded-2xl border border-emerald-400/20 bg-gradient-to-r from-[#10443F] to-[#102A35] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-emerald-200">
                    YOUR REVISION PROGRESS
                  </p>

                  <h2 className="mt-2 text-3xl font-bold">
                    {progress}% completed
                  </h2>

                  <p className="mt-2 text-sm text-slate-300">
                    {completedCount} of {plan.length} revision tasks completed.
                  </p>
                </div>

                <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-emerald-400/40 bg-emerald-500/10">
                  <span className="text-xl font-bold text-emerald-300">
                    {progress}%
                  </span>
                </div>
              </div>

              <div className="mt-6 h-3 overflow-hidden rounded-full bg-black/20">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </section>

            {/* Summary cards */}
            <section className="mt-7 grid gap-4 sm:grid-cols-3">
              <article className="rounded-2xl border border-white/10 bg-[#102A35] p-5">
                <p className="text-sm text-slate-400">
                  Topics to revise
                </p>
                <p className="mt-3 text-3xl font-bold">
                  {plan.length}
                </p>
              </article>

              <article className="rounded-2xl border border-white/10 bg-[#102A35] p-5">
                <p className="text-sm text-slate-400">
                  High priority topics
                </p>
                <p className="mt-3 text-3xl font-bold text-rose-300">
                  {highPriority}
                </p>
              </article>

              <article className="rounded-2xl border border-white/10 bg-[#102A35] p-5">
                <p className="text-sm text-slate-400">
                  Completed tasks
                </p>
                <p className="mt-3 text-3xl font-bold text-emerald-300">
                  {completedCount}
                </p>
              </article>
            </section>

            {/* Revision schedule */}
            <section className="mt-9">
              <div className="mb-5">
                <h2 className="text-xl font-bold">
                  Your revision schedule
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Work through the topics in priority order.
                </p>
              </div>

              {plan.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#102A35] p-10 text-center">
                  <div className="text-4xl text-emerald-300">▦</div>

                  <h3 className="mt-4 font-semibold">
                    Your study plan is waiting
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
                    Complete an assessment with topic information to generate
                    your personalized revision schedule.
                  </p>

                  <Link
                    href="/study"
                    className="mt-5 inline-block rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820]"
                  >
                    Take an assessment →
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {plan.map((task) => {
                    const completed = completedTasks.includes(task.id);

                    return (
                      <article
                        key={task.id}
                        className={`rounded-2xl border bg-[#102A35] p-5 transition ${
                          completed
                            ? "border-emerald-400/30 opacity-75"
                            : "border-white/10"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-500/10 font-bold text-emerald-300">
                              {task.day}
                            </div>

                            <div>
                              <p className="text-xs font-semibold text-emerald-300">
                                REVISION SESSION {task.day}
                              </p>

                              <h3 className={`mt-1 font-semibold ${
                                completed ? "text-slate-400 line-through" : ""
                              }`}>
                                {task.topic}
                              </h3>

                              <p className="mt-2 text-sm text-slate-400">
                                {task.activity}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                              task.priority === "High"
                                ? "bg-rose-500/15 text-rose-300"
                                : task.priority === "Medium"
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-emerald-500/15 text-emerald-300"
                            }`}
                          >
                            {task.priority} priority
                          </span>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                          <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                            <span>◷ {task.duration}</span>
                            <span>Mastery: {task.mastery}%</span>
                            <span>{task.appearances} assessment(s)</span>
                          </div>

                          <label className="flex cursor-pointer items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={completed}
                              onChange={() => toggleTask(task.id)}
                              className="h-4 w-4 accent-emerald-500"
                            />

                            <span className={
                              completed
                                ? "text-emerald-300"
                                : "text-slate-300"
                            }>
                              {completed ? "Completed" : "Mark complete"}
                            </span>
                          </label>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <footer className="mt-10 border-t border-white/10 py-5 text-center text-xs text-slate-500">
              GapFinder AI · Small revision steps lead to strong understanding.
            </footer>

          </div>
        </section>
      </div>
    </main>
  );
}
