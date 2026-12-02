
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { getStudySessions, type StudySession } from "@/lib/progress";

export default function AssessmentPage() {
  const [sessions, setSessions] = useState<StudySession[]>([]);

  useEffect(() => {
    setSessions(getStudySessions());
  }, []);

  const total = sessions.length;

  const average = total
    ? Math.round(
        sessions.reduce((sum, session) => sum + session.mastery, 0) / total
      )
    : 0;

  const solid = sessions.reduce((sum, s) => sum + s.solid, 0);
  const partial = sessions.reduce((sum, s) => sum + s.partial, 0);
  const gaps = sessions.reduce((sum, s) => sum + s.gaps, 0);

  const stats = [
    {
      title: "Completed assessments",
      value: total,
      color: "text-white",
    },
    {
      title: "Average score",
      value: `${average}%`,
      color: "text-emerald-300",
    },
    {
      title: "Strong answers",
      value: solid,
      color: "text-emerald-300",
    },
    {
      title: "Knowledge gaps",
      value: gaps,
      color: "text-rose-300",
    },
  ];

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
                  TEST YOUR KNOWLEDGE
                </p>

                <h1 className="mt-2 text-3xl font-bold">
                  AI Assessment
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Review your assessment performance and improve your understanding.
                </p>
              </div>

              <Link
                href="/study"
                className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400"
              >
                + Start assessment
              </Link>
            </header>

            {/* Statistics */}
            <section className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <article
                  key={stat.title}
                  className="rounded-2xl border border-white/10 bg-[#102A35] p-5"
                >
                  <p className="text-sm text-slate-400">
                    {stat.title}
                  </p>

                  <p className={`mt-4 text-3xl font-bold ${stat.color}`}>
                    {stat.value}
                  </p>
                </article>
              ))}
            </section>

            {/* Assessment history */}
            <section className="mt-10">
              <div className="mb-5">
                <h2 className="text-xl font-bold">
                  Assessment history
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Your previously completed assessments.
                </p>
              </div>

              {sessions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#102A35] p-10 text-center">
                  <div className="text-4xl text-emerald-300">◎</div>

                  <h3 className="mt-4 font-semibold">
                    No assessments yet
                  </h3>

                  <p className="mt-2 text-sm text-slate-400">
                    Start your first assessment to track your performance.
                  </p>

                  <Link
                    href="/study"
                    className="mt-5 inline-block rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820]"
                  >
                    Start your assessment →
                  </Link>
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#102A35]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-white/10 bg-white/[0.03] text-slate-400">
                        <tr>
                          <th className="p-4 font-medium">Study material</th>
                          <th className="p-4 font-medium">Date</th>
                          <th className="p-4 font-medium">Questions</th>
                          <th className="p-4 font-medium">Score</th>
                          <th className="p-4 font-medium">Result</th>
                        </tr>
                      </thead>

                      <tbody>
                        {sessions.map((session) => (
                          <tr
                            key={session.id}
                            className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]"
                          >
                            <td className="p-4 font-medium">
                              {session.title}
                            </td>

                            <td className="p-4 text-slate-400">
                              {new Date(session.date).toLocaleDateString()}
                            </td>

                            <td className="p-4 text-slate-400">
                              {session.totalQuestions}
                            </td>

                            <td className="p-4 font-semibold text-emerald-300">
                              {session.mastery}%
                            </td>

                            <td className="p-4">
                              <span className="rounded-lg bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
                                Completed
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>

            {/* Answer breakdown */}
            <section className="mt-8 rounded-2xl border border-white/10 bg-[#102A35] p-6">
              <h2 className="text-lg font-bold">
                Overall answer breakdown
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Your answer classifications across completed assessments.
              </p>

              <div className="mt-6 space-y-5">
                {[
                  {
                    label: "Solid understanding",
                    value: solid,
                    color: "bg-emerald-400",
                  },
                  {
                    label: "Partial understanding",
                    value: partial,
                    color: "bg-amber-400",
                  },
                  {
                    label: "Knowledge gaps",
                    value: gaps,
                    color: "bg-rose-400",
                  },
                ].map((item) => {
                  const totalAnswers = solid + partial + gaps;
                  const percentage = totalAnswers
                    ? (item.value / totalAnswers) * 100
                    : 0;

                  return (
                    <div key={item.label}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-300">
                          {item.label}
                        </span>

                        <span className="text-slate-400">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <footer className="mt-10 border-t border-white/10 py-5 text-center text-xs text-slate-500">
              GapFinder AI · Every assessment brings you closer to mastery.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
