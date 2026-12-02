
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppSidebar } from "@/components/app-sidebar";
import { getStudySessions, type StudySession } from "@/lib/progress";

export default function KnowledgeGapsPage() {
  const [sessions, setSessions] = useState<StudySession[]>([]);

  useEffect(() => {
    setSessions(getStudySessions());
  }, []);

  const totalQuestions = sessions.reduce(
    (sum, session) => sum + session.totalQuestions,
    0
  );

  const totalSolid = sessions.reduce(
    (sum, session) => sum + session.solid,
    0
  );

  const totalPartial = sessions.reduce(
    (sum, session) => sum + session.partial,
    0
  );

  const totalGaps = sessions.reduce(
    (sum, session) => sum + session.gaps,
    0
  );

  const reviewSessions = [...sessions]
    .filter((session) => session.gaps + session.partial > 0)
    .sort((a, b) => a.mastery - b.mastery);

  const topicMap = new Map<
    string,
    { appearances: number; totalMastery: number }
  >();

  sessions.forEach((session) => {
    session.topics.forEach((topic) => {
      const current = topicMap.get(topic) ?? {
        appearances: 0,
        totalMastery: 0,
      };

      current.appearances += 1;
      current.totalMastery += session.mastery;

      topicMap.set(topic, current);
    });
  });

  const topics = [...topicMap.entries()]
    .map(([name, data]) => ({
      name,
      appearances: data.appearances,
      mastery: Math.round(data.totalMastery / data.appearances),
    }))
    .sort((a, b) => a.mastery - b.mastery);

  const stats = [
    {
      label: "Knowledge gaps",
      value: totalGaps,
      color: "text-rose-300",
      icon: "!",
    },
    {
      label: "Partial understanding",
      value: totalPartial,
      color: "text-amber-300",
      icon: "◐",
    },
    {
      label: "Strong answers",
      value: totalSolid,
      color: "text-emerald-300",
      icon: "✓",
    },
    {
      label: "Questions assessed",
      value: totalQuestions,
      color: "text-white",
      icon: "◎",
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
                  PERSONALIZED LEARNING
                </p>

                <h1 className="mt-2 text-3xl font-bold">
                  Knowledge Gaps
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Discover concepts that need more attention.
                </p>
              </div>

              <Link
                href="/study"
                className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400"
              >
                Start learning →
              </Link>
            </header>

            {/* Overview cards */}
            <section className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <article
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-[#102A35] p-5 transition hover:border-emerald-400/20"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-400">
                      {stat.label}
                    </p>

                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-lg text-emerald-300">
                      {stat.icon}
                    </span>
                  </div>

                  <p className={`mt-5 text-3xl font-bold ${stat.color}`}>
                    {stat.value}
                  </p>
                </article>
              ))}
            </section>

            {/* Knowledge analysis */}
            <section className="mt-9 grid gap-6 lg:grid-cols-2">

              {/* Answer distribution */}
              <article className="rounded-2xl border border-white/10 bg-[#102A35] p-6">
                <h2 className="text-lg font-bold">
                  Understanding distribution
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Breakdown of all your assessed answers.
                </p>

                <div className="mt-7 flex h-4 overflow-hidden rounded-full bg-white/10">
                  {totalQuestions > 0 ? (
                    <>
                      <div
                        className="bg-emerald-400"
                        style={{
                          width: `${(totalSolid / totalQuestions) * 100}%`,
                        }}
                      />

                      <div
                        className="bg-amber-400"
                        style={{
                          width: `${(totalPartial / totalQuestions) * 100}%`,
                        }}
                      />

                      <div
                        className="bg-rose-400"
                        style={{
                          width: `${(totalGaps / totalQuestions) * 100}%`,
                        }}
                      />
                    </>
                  ) : null}
                </div>

                <div className="mt-6 space-y-4">
                  {[
                    {
                      label: "Solid understanding",
                      value: totalSolid,
                      color: "bg-emerald-400",
                    },
                    {
                      label: "Partial understanding",
                      value: totalPartial,
                      color: "bg-amber-400",
                    },
                    {
                      label: "Knowledge gaps",
                      value: totalGaps,
                      color: "bg-rose-400",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`h-3 w-3 rounded-full ${item.color}`}
                        />

                        <span className="text-sm text-slate-300">
                          {item.label}
                        </span>
                      </div>

                      <span className="text-sm font-semibold">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </article>

              {/* Review priority */}
              <article className="rounded-2xl border border-white/10 bg-[#102A35] p-6">
                <h2 className="text-lg font-bold">
                  Recommended revision
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Assessments with incomplete answers or knowledge gaps.
                </p>

                {reviewSessions.length === 0 ? (
                  <div className="mt-7 rounded-xl border border-dashed border-white/15 p-6 text-center">
                    <span className="text-3xl text-emerald-300">✦</span>

                    <p className="mt-3 text-sm font-semibold">
                      No review priorities yet
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      Complete an assessment to discover areas for improvement.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    {reviewSessions.slice(0, 5).map((session) => (
                      <div
                        key={session.id}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate text-sm font-semibold">
                            {session.title}
                          </p>

                          <span className="shrink-0 text-sm font-bold text-rose-300">
                            {session.mastery}%
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-400">
                          {session.gaps} gaps · {session.partial} partial answers
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <Link
                  href="/study"
                  className="mt-5 inline-block text-sm font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  Revise your material →
                </Link>
              </article>
            </section>

            {/* Topic analysis */}
            <section className="mt-9 rounded-2xl border border-white/10 bg-[#102A35] p-6">
              <h2 className="text-lg font-bold">
                Topic overview
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Topics recorded in your assessments, with their associated
                assessment-level mastery averages.
              </p>

              {topics.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-white/15 p-8 text-center">
                  <p className="font-semibold">
                    No topic data available
                  </p>

                  <p className="mt-2 text-sm text-slate-400">
                    Complete an AI assessment to populate your topic overview.
                  </p>

                  <Link
                    href="/study"
                    className="mt-4 inline-block text-sm font-semibold text-emerald-300"
                  >
                    Start an assessment →
                  </Link>
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {topics.map((topic) => (
                    <div key={topic.name}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium">
                          {topic.name}
                        </span>

                        <span className="text-xs text-slate-400">
                          {topic.mastery}% associated session average · {topic.appearances} assessment(s)
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full ${
                            topic.mastery >= 70
                              ? "bg-emerald-400"
                              : topic.mastery >= 40
                                ? "bg-amber-400"
                                : "bg-rose-400"
                          }`}
                          style={{ width: `${topic.mastery}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-5 text-slate-500">
                Note: Topic mastery currently uses the average score of
                assessments containing that topic. It is not an individual
                topic score. More detailed topic-level grading can be added
                later.
              </p>
            </section>

            {/* Footer */}
            <footer className="mt-9 border-t border-white/10 py-5 text-center text-xs text-slate-500">
              GapFinder AI · Identify gaps. Improve understanding. Master concepts.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
