"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getDocuments,
  deleteDocument,
  type StoredDocument,
} from "@/lib/documents";
import {
  getStudySessions,
  type StudySession,
} from "@/lib/progress";
import { AppSidebar } from "@/components/app-sidebar";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<StoredDocument[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [selectedDocument, setSelectedDocument] =
    useState<StoredDocument | null>(null);
  const [search, setSearch] = useState("");

  function refreshData() {
    setDocuments(getDocuments());
    setSessions(getStudySessions());
  }

  useEffect(() => {
    refreshData();
  }, []);

  function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document?"
    );

    if (!confirmed) return;

    deleteDocument(id);

    if (selectedDocument?.id === id) {
      setSelectedDocument(null);
    }

    refreshData();
  }

  const filteredDocuments = documents.filter((document) => {
    const query = search.toLowerCase();

    return (
      document.title.toLowerCase().includes(query) ||
      document.fileName.toLowerCase().includes(query)
    );
  });

  const averageScore = sessions.length
    ? Math.round(
        sessions.reduce((sum, session) => sum + session.mastery, 0) /
          sessions.length
      )
    : 0;

  return (
    <main className="min-h-screen bg-[#091820] text-white">
      <div className="flex min-h-screen">
        <AppSidebar />

        <section className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
          <div className="mx-auto max-w-6xl">
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-emerald-300">
                  YOUR MATERIALS
                </p>

                <h1 className="mt-2 text-3xl font-bold">
                  Document Library
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Manage and revisit your uploaded study materials.
                </p>
              </div>

              <Link
                href="/study"
                className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400"
              >
                + Upload Material
              </Link>
            </header>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-[#102A35] p-5">
                <p className="text-sm text-slate-400">
                  Saved Documents
                </p>
                <p className="mt-3 text-3xl font-bold">
                  {documents.length}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#102A35] p-5">
                <p className="text-sm text-slate-400">
                  Assessments
                </p>
                <p className="mt-3 text-3xl font-bold">
                  {sessions.length}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#102A35] p-5">
                <p className="text-sm text-slate-400">
                  Average Score
                </p>
                <p className="mt-3 text-3xl font-bold text-emerald-300">
                  {averageScore}%
                </p>
              </div>
            </div>

            <section className="mt-9">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold">
                    Your Study Materials
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    Your saved notes and extracted document content.
                  </p>
                </div>

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search documents..."
                  className="w-full rounded-xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-400 sm:w-64"
                />
              </div>

              {filteredDocuments.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-[#102A35] p-10 text-center">
                  <div className="text-4xl text-emerald-300">
                    ▤
                  </div>

                  <h3 className="mt-4 font-semibold">
                    {documents.length === 0
                      ? "Your library is empty"
                      : "No matching documents"}
                  </h3>

                  <p className="mt-2 text-sm text-slate-400">
                    {documents.length === 0
                      ? "Upload your notes and successfully index them to save them here."
                      : "Try searching with another document name."}
                  </p>

                  {documents.length === 0 && (
                    <Link
                      href="/study"
                      className="mt-5 inline-block rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-[#071820]"
                    >
                      Upload Your First Material →
                    </Link>
                  )}
                </div>
              ) : (
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {filteredDocuments.map((document) => (
                    <article
                      key={document.id}
                      className="rounded-2xl border border-white/10 bg-[#102A35] p-5 transition hover:border-emerald-400/30"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-xl text-emerald-300">
                            ▤
                          </div>

                          <div className="min-w-0">
                            <h3 className="truncate font-semibold">
                              {document.title}
                            </h3>

                            <p className="mt-1 truncate text-xs text-slate-400">
                              {document.fileName}
                            </p>
                          </div>
                        </div>

                        <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
                          Saved
                        </span>
                      </div>

                      <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-white/10 pt-4">
                        <p className="text-xs text-slate-400">
                          {new Date(
                            document.uploadedAt
                          ).toLocaleDateString()}
                        </p>

                        <p className="text-xs text-slate-400">
                          {document.extractedText.length.toLocaleString()} characters
                        </p>
                      </div>

                      <div className="mt-4 flex gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedDocument(document)
                          }
                          className="flex-1 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400"
                        >
                          View Material
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(document.id)}
                          className="rounded-xl border border-rose-400/20 px-4 py-2.5 text-sm text-rose-300 transition hover:bg-rose-500/10"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {selectedDocument && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
                <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-white/10 bg-[#102A35]">
                  <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5">
                    <div className="min-w-0">
                      <h2 className="text-xl font-bold">
                        {selectedDocument.title}
                      </h2>

                      <p className="mt-1 text-xs text-slate-400">
                        {selectedDocument.fileName}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedDocument(null)}
                      aria-label="Close document"
                      className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="overflow-y-auto p-5">
                    <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-slate-200">
                      {selectedDocument.extractedText}
                    </pre>
                  </div>

                  <div className="border-t border-white/10 p-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedDocument(null)}
                      className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#071820]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            <section className="mt-10">
              <h2 className="text-xl font-bold">
                Assessment History
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Your previous assessment results.
              </p>

              {sessions.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-white/10 bg-[#102A35] p-6 text-sm text-slate-400">
                  No completed assessments yet.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {sessions.map((session) => (
                    <article
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#102A35] p-5"
                    >
                      <div>
                        <h3 className="font-semibold">
                          {session.title}
                        </h3>

                        <p className="mt-1 text-xs text-slate-400">
                          {new Date(session.date).toLocaleDateString()}
                          {" · "}
                          {session.totalQuestions} questions
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xl font-bold text-emerald-300">
                          {session.mastery}%
                        </p>
                        <p className="text-xs text-slate-400">
                          {session.solid} solid · {session.partial} partial · {session.gaps} gaps
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}