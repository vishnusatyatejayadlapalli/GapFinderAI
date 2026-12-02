
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppSidebar } from "@/components/app-sidebar";
import {
  getStudySessions,
  type StudySession,
} from "@/lib/progress";

export default function AnalyticsPage() {
  const [sessions, setSessions] = useState<StudySession[]>([]);

  useEffect(() => {
    setSessions(getStudySessions());
  }, []);

  const analytics = useMemo(() => {
    const total = sessions.length;

    const average = total
      ? Math.round(
          sessions.reduce((sum, item) => sum + item.mastery, 0) / total
        )
      : 0;

    const best = total
      ? Math.max(...sessions.map((item) => item.mastery))
      : 0;

    const totalQuestions = sessions.reduce(
      (sum, item) => sum + item.totalQuestions,
      0
    );

    const solid = sessions.reduce((sum, item) => sum + item.solid, 0);
    const partial = sessions.reduce((sum, item) => sum + item.partial, 0);
    const gaps = sessions.reduce((sum, item) => sum + item.gaps, 0);

    const topicMap = new Map<string, { score: number; count: number }>();

    sessions.forEach((session) => {
      session.topics.forEach((topic) => {
        const current = topicMap.get(topic) ?? { score: 0, count: 0 };

        current.score += session.mastery;
        current.count += 1;

        topicMap.set(topic, current);
      });
    });

    const topics = [...topicMap.entries()]
      .map(([name, data]) => ({
        name,
        mastery: Math.round(data.score / data.count),
      }))
      .sort((a, b) => a.mastery - b.mastery);

    const chronological = [...sessions].reverse();

    return {
      total,
      average,
      best,
      totalQuestions,
      solid,
      partial,
      gaps,
      topics,
      chronological,
    };
  }, [sessions]);

  const maxMastery = Math.max(
    100,
    ...analytics.chronological.map((item) => item.mastery)
  );

  const cards = [
    {
      label: "Total assessments",
      value: analytics.total,
      detail: "Completed learning checks",
      icon: "▣",
    },
    {
      label: "Average mastery",
      value: `${analytics.average}%`,
      detail: "Across completed assessments",
      icon: "↗",
    },
    {
      label: "Best score",
      value: `${analytics.best}%`,
      detail: "Highest assessment result",
      icon: "✦",
    },
    {
      label: "Questions assessed",
      value: analytics.totalQuestions,
      detail: "Total questions evaluated",
      icon: "◎",
    },
  ];

  const distribution = [
    {
      label: "Solid understanding",
      value: analytics.solid,
      color: "bg-emerald-400",
      text: "text-emerald-300",
    },
    {
      label: "Partial understanding",
      value: analytics.partial,
      color: "bg-amber-400",
      text: "text-amber-300",
    },
    {
      label: "Knowledge gaps",
      value: analytics.gaps,
      color: "bg-rose-400",
      text: "text-rose-300",
    },
  ];

  return (
    <main className="min-h-screen bg-[#091820] text-white">
      <div className="flex min-h-screen">
        <AppSidebar />

        <section className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
          <div className="mx-auto max-w-7xl">

            {/* Header */}
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-emerald-300">
                  PERFORMANCE INSIGHTS
                </p>

                <h1 className="mt-2 text-3xl font-bold">
                  Learning Analytics
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Track your progress and understand your learning performance.
                </p>
              </div>

              <Link
                href="/study"
                className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400"
              >
                New assessment →
              </Link>
            </header>

            {/* Statistics */}
            <section className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => (
                <article
                  key={card.label}
                  className="rounded-2xl border border-white/10 bg-[#102A35] p-5 transition hover:border-emerald-400/30"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-400">
                      {card.label}
                    </p>

                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-lg text-emerald-300">
                      {card.icon}
                    </span>
                  </div>

                  <p className="mt-5 text-3xl font-bold">
                    {card.value}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    {card.detail}
                  </p>
                </article>
              ))}
            </section>

            {/* Performance trend */}
            <section className="mt-8 rounded-2xl border border-white/10 bg-[#102A35] p-6">
              <h2 className="text-lg font-bold">
                Assessment performance trend
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Mastery scores across your completed assessments.
              </p>

              {analytics.chronological.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-white/15 p-8 text-center">
                  <p className="font-semibold">
                    No performance data yet
                  </p>

                  <p className="mt-2 text-sm text-slate-400">
                    Complete assessments to generate your performance trend.
                  </p>
                </div>
              ) : (
                <div className="mt-8 overflow-x-auto">
                  <div
                    className="flex min-w-[420px] items-end gap-3"
                    style={{ height: "240px" }}
                  >
                    {analytics.chronological.map((session, index) => (
                      <div
                        key={session.id}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                      >
                        <span className="text-xs font-semibold text-emerald-300">
                          {session.mastery}%
                        </span>

                        <div className="flex h-[175px] w-full items-end justify-center rounded-t-lg bg-white/[0.03]">
                          <div
                            className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-emerald-700 to-emerald-300 transition-all"
                            style={{
                              height: `${Math.max(
                                3,
                                (session.mastery / maxMastery) * 100
                              )}%`,
                            }}
                            title={`${session.title}: ${session.mastery}%`}
                          />
                        </div>

                        <span className="text-xs text-slate-500">
                          #{index + 1}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 text-center text-xs text-slate-500">
                    Assessments shown in chronological order · Older → Newer
                  </p>
                </div>
              )}
            </section>

            {/* Answer distribution and topics */}
            <section className="mt-8 grid gap-6 lg:grid-cols-2">

              {/* Answer distribution */}
              <article className="rounded-2xl border border-white/10 bg-[#102A35] p-6">
                <h2 className="text-lg font-bold">
                  Answer distribution
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  How well you answered assessed questions.
                </p>

                <div className="mt-7 flex h-4 overflow-hidden rounded-full bg-white/10">
                  {analytics.totalQuestions > 0 &&
                    distribution.map((item) => (
                      <div
                        key={item.label}
                        className={item.color}
                        style={{
                          width: `${
                            (item.value / analytics.totalQuestions) * 100
                          }%`,
                        }}
                      />
                    ))}
                </div>

                <div className="mt-6 space-y-5">
                  {distribution.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`h-3 w-3 rounded-full ${item.color}`}
                        />

                        <span className="text-sm text-slate-300">
                          {item.label}
                        </span>
                      </div>

                      <span className={`font-bold ${item.text}`}>
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </article>

              {/* Topic mastery */}
              <article className="rounded-2xl border border-white/10 bg-[#102A35] p-6">
                <h2 className="text-lg font-bold">
                  Topic mastery
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Assessment-level averages for topics in your sessions.
                </p>

                {analytics.topics.length === 0 ? (
                  <p className="mt-8 text-center text-sm text-slate-400">
                    No topic information available yet.
                  </p>
                ) : (
                  <div className="mt-6 space-y-5">
                    {analytics.topics.slice(0, 6).map((topic) => (
                      <div key={topic.name}>
                        <div className="mb-2 flex justify-between gap-3">
                          <span className="truncate text-sm">
                            {topic.name}
                          </span>

                          <span className="text-xs font-semibold text-slate-400">
                            {topic.mastery}%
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
              </article>
            </section>

            {/* Recent activity */}
            <section className="mt-8 rounded-2xl border border-white/10 bg-[#102A35] p-6">
              <h2 className="text-lg font-bold">
                Recent learning activity
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Your latest completed assessments.
              </p>

              {sessions.length === 0 ? (
                <p className="mt-6 text-sm text-slate-400">
                  Your assessment activity will appear here.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {sessions.slice(0, 5).map((session) => (
                    <div
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold">
                          {session.title}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {new Date(session.date).toLocaleDateString()} ·{" "}
                          {session.totalQuestions} questions
                        </p>
                      </div>

                      <span className="rounded-lg bg-emerald-500/15 px-3 py-2 text-sm font-bold text-emerald-300">
                        {session.mastery}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <footer className="mt-10 border-t border-white/10 py-5 text-center text-xs text-slate-500">
              GapFinder AI · Measure progress. Improve continuously.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
