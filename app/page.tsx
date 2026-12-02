
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getStudyStats, type StudySession } from "@/lib/progress";
import { AppSidebar } from "@/components/app-sidebar";

const initialStats = {
  documents: 0,
  assessments: 0,
  knowledgeScore: 0,
  topicsMastered: 0,
  recentSessions: [] as StudySession[],
};

export default function Dashboard() {
  const [stats, setStats] = useState(initialStats);

  useEffect(() => {
    setStats(getStudyStats());
  }, []);

  const sessions = stats.recentSessions;

  const cards = [
    {
      title: "Documents",
      value: stats.documents,
      description: "Study materials processed",
      icon: "▤",
    },
    {
      title: "Assessments",
      value: stats.assessments,
      description: "Completed assessments",
      icon: "◎",
    },
    {
      title: "Knowledge score",
      value: `${stats.knowledgeScore}%`,
      description: "Average assessment score",
      icon: "↗",
    },
    {
      title: "Topics mastered",
      value: stats.topicsMastered,
      description: "Topics with strong understanding",
      icon: "✦",
    },
  ];

  const actions = [
    {
      icon: "✧",
      title: "Upload your study notes",
      description: "Start a new learning session",
    },
    {
      icon: "◉",
      title: "Check your understanding",
      description: "Generate questions from your notes",
    },
    {
      icon: "✦",
      title: "Learn a difficult concept",
      description: "Use AI reteaching from your notes",
    },
  ];

  return (
    <main className="min-h-screen bg-[#091820] text-white">
      <div className="flex min-h-screen">

        {/* New reusable sidebar */}
        <AppSidebar />

        {/* Main content */}
        <section className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">

            {/* Header */}
            <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-emerald-300">
                  LEARNING OVERVIEW
                </p>

                <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                  Welcome to GapFinder AI
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Understand your knowledge. Discover your learning gaps.
                </p>
              </div>

              <Link
                href="/study"
                className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#071820] shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-400"
              >
                + New study session
              </Link>
            </header>

            {/* Welcome banner */}
            <section className="relative mb-8 overflow-hidden rounded-3xl border border-emerald-400/15 bg-gradient-to-r from-[#10443F] via-[#123D42] to-[#142B39] p-7 sm:p-9">
              <div className="relative z-10 max-w-2xl">

                <span className="inline-flex rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                  AI POWERED LEARNING
                </span>

                <h2 className="mt-5 text-2xl font-bold sm:text-3xl">
                  Learn smarter, not harder.
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
                  Upload your study material, test your understanding,
                  identify knowledge gaps, and strengthen difficult concepts
                  with AI-powered personalized learning.
                </p>

                <Link
                  href="/study"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-[#09201F] transition hover:bg-emerald-300"
                >
                  Explore study workspace →
                </Link>
              </div>

              <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[35px] border-emerald-300/10" />

              <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full border-[30px] border-teal-200/10" />
            </section>

            {/* Statistics */}
            <section className="mb-9">
              <div className="mb-5">
                <h2 className="text-lg font-bold">
                  Your learning statistics
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Your progress based on completed assessments
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                  <article
                    key={card.title}
                    className="rounded-2xl border border-white/10 bg-[#102A35] p-5 transition hover:-translate-y-1 hover:border-emerald-400/30"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-400">
                        {card.title}
                      </p>

                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-xl text-emerald-300">
                        {card.icon}
                      </span>
                    </div>

                    <p className="mt-5 text-3xl font-bold tracking-tight">
                      {card.value}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      {card.description}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {/* Learning activity and recommended actions */}
            <div className="grid gap-6 lg:grid-cols-2">

              {/* Learning activity */}
              <article className="min-h-72 rounded-2xl border border-white/10 bg-[#102A35] p-6">

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold">
                      Learning activity
                    </h2>

                    <p className="mt-1 text-xs text-slate-400">
                      Your recent assessment history
                    </p>
                  </div>

                  <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
                    {stats.assessments} assessments
                  </span>
                </div>

                {sessions.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-dashed border-white/15 p-6 text-center">

                    <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-emerald-500/10 text-xl text-emerald-300">
                      ▤
                    </div>

                    <p className="mt-4 text-sm font-semibold">
                      No learning activity yet
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      Complete your first assessment to see your progress here.
                    </p>

                    <Link
                      href="/study"
                      className="mt-4 inline-block text-sm font-semibold text-emerald-300 hover:text-emerald-200"
                    >
                      Go to study workspace →
                    </Link>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    {sessions.map((session) => (
                      <div
                        key={session.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-emerald-400/30"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {session.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {new Date(session.date).toLocaleDateString()}
                            {" · "}
                            {session.totalQuestions} questions
                          </p>
                        </div>

                        <span className="shrink-0 rounded-lg bg-emerald-500/15 px-3 py-2 text-sm font-bold text-emerald-300">
                          {session.mastery}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>

              {/* Recommended actions */}
              <article className="min-h-72 rounded-2xl border border-white/10 bg-[#102A35] p-6">

                <h2 className="font-bold">
                  Recommended next actions
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Make progress with your study material
                </p>

                <div className="mt-6 space-y-3">
                  {actions.map((action) => (
                    <Link
                      key={action.title}
                      href="/study"
                      className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-emerald-400/40 hover:bg-emerald-500/5"
                    >
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15 text-lg text-emerald-300">
                        {action.icon}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">
                          {action.title}
                        </span>

                        <span className="mt-1 block text-xs text-slate-400">
                          {action.description}
                        </span>
                      </span>

                      <span className="text-emerald-300">
                        →
                      </span>
                    </Link>
                  ))}
                </div>
              </article>
            </div>

            {/* Footer */}
            <footer className="mt-9 border-t border-white/10 py-5 text-center text-xs text-slate-500">
              GapFinder AI · Learn what you know. Discover what you don't.
            </footer>

          </div>
        </section>
      </div>
    </main>
  );
}
