
"use client";

import { useState } from "react";
import Link from "next/link";
import { AppSidebar } from "@/components/app-sidebar";
import type { Passage } from "@/lib/types";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export default function TutorPage() {
  const [notes, setNotes] = useState("");
  const [passages, setPassages] = useState<Passage[]>([]);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");

  async function prepareNotes() {
    if (notes.trim().length < 400) {
      setError("Please enter at least 400 characters of study material.");
      return;
    }

    setError("");
    setLoadingNotes(true);

    try {
      const response = await fetch("/api/ingest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: notes }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not process your notes.");
      }

      setPassages(data.passages);
      setMessages([
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Your study material has been processed successfully. Ask me a question about the concepts in your notes!",
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoadingNotes(false);
    }
  }

  async function askTutor(value?: string) {
    const userQuestion = (value ?? question).trim();

    if (!userQuestion || !passages.length || asking) return;

    setError("");
    setQuestion("");

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: userQuestion,
    };

    const assistantId = crypto.randomUUID();

    setMessages((current) => [
      ...current,
      userMessage,
      {
        id: assistantId,
        role: "assistant",
        content: "",
      },
    ]);

    setAsking(true);

    try {
      const response = await fetch("/api/reteach", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          passages,
          question: userQuestion,
          gap: `Explain the answer to this student's question: ${userQuestion}. Use the supplied notes and clarify the concept.`,
          topic: "Student question",
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "The tutor could not answer.");
      }

      if (!response.body) {
        throw new Error("The tutor returned an empty response.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let answer = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        answer += decoder.decode(value, { stream: true });

        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId
              ? { ...message, content: answer }
              : message
          )
        );
      }

      answer += decoder.decode();

      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId
            ? { ...message, content: answer }
            : message
        )
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";

      setMessages((current) =>
        current.filter((item) => item.id !== assistantId)
      );

      setError(message);
    } finally {
      setAsking(false);
    }
  }

  function resetTutor() {
    setPassages([]);
    setMessages([]);
    setNotes("");
    setQuestion("");
    setError("");
  }

  const suggestions = [
    "Explain the most important concepts.",
    "Give me a simple example.",
    "What are the key points to remember?",
    "Explain this topic step by step.",
  ];

  return (
    <main className="min-h-screen bg-[#091820] text-white">
      <div className="flex min-h-screen">
        <AppSidebar />

        <section className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
          <div className="mx-auto max-w-5xl">

            {/* Header */}
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-emerald-300">
                  YOUR PERSONAL LEARNING ASSISTANT
                </p>

                <h1 className="mt-2 text-3xl font-bold">
                  AI Tutor
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Ask questions and understand difficult concepts using your notes.
                </p>
              </div>

              {passages.length > 0 && (
                <button
                  type="button"
                  onClick={resetTutor}
                  disabled={asking}
                  className="rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300 transition hover:border-emerald-400/40 hover:text-emerald-300 disabled:opacity-40"
                >
                  New learning session
                </button>
              )}
            </header>

            {!passages.length ? (
              /* Material setup */
              <section className="mt-8 rounded-2xl border border-white/10 bg-[#102A35] p-6 sm:p-8">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-500/10 text-2xl text-emerald-300">
                  ✧
                </div>

                <h2 className="mt-5 text-2xl font-bold">
                  Let's learn something new.
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                  First, provide your study material. Your tutor will process
                  the notes and use their passages to answer your questions.
                </p>

                <label
                  htmlFor="tutor-notes"
                  className="mt-7 block text-sm font-semibold"
                >
                  Your study material
                </label>

                <textarea
                  id="tutor-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Paste your lecture notes, textbook content, or study material here..."
                  className="mt-3 min-h-72 w-full resize-y rounded-2xl border border-white/10 bg-[#193C45] p-4 text-sm leading-6 text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />

                <div className="mt-2 flex justify-between text-xs text-slate-400">
                  <span>Paste at least 400 characters.</span>
                  <span>{notes.length.toLocaleString()} characters</span>
                </div>

                {error && (
                  <p className="mt-4 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-300">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={prepareNotes}
                  disabled={loadingNotes || notes.trim().length < 400}
                  className="mt-6 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-[#071820] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {loadingNotes
                    ? "Processing your notes..."
                    : "Prepare my AI Tutor →"}
                </button>
              </section>
            ) : (
              /* Tutor workspace */
              <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#102A35]">

                {/* Tutor status */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-500/15 text-xl text-emerald-300">
                      ✧
                    </div>

                    <div>
                      <h2 className="font-bold">GapFinder AI Tutor</h2>
                      <p className="mt-1 text-xs text-emerald-300">
                        <span className="mr-1">●</span>
                        Study material ready · {passages.length} passages
                      </p>
                    </div>
                  </div>

                  <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                    Notes-based learning
                  </span>
                </div>

                {/* Conversation */}
                <div className="min-h-[350px] space-y-5 p-5 sm:p-7">
                  {messages.length === 0 && (
                    <div className="py-12 text-center">
                      <p className="text-3xl text-emerald-300">✧</p>
                      <h3 className="mt-4 font-semibold">
                        What would you like to understand?
                      </h3>
                      <p className="mt-2 text-sm text-slate-400">
                        Ask your first question below.
                      </p>
                    </div>
                  )}

                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.role === "user"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl p-4 sm:max-w-[80%] ${
                          message.role === "user"
                            ? "rounded-br-sm bg-emerald-500 text-[#071820]"
                            : "rounded-bl-sm border border-white/10 bg-[#193C45] text-slate-200"
                        }`}
                      >
                        <p className={`mb-2 text-xs font-bold ${
                          message.role === "user"
                            ? "text-[#0B4738]"
                            : "text-emerald-300"
                        }`}>
                          {message.role === "user" ? "YOU" : "AI TUTOR"}
                        </p>

                        <p className="whitespace-pre-wrap text-sm leading-7">
                          {message.content || "Thinking..."}
                        </p>
                      </div>
                    </div>
                  ))}

                  {asking && (
                    <p className="text-xs text-emerald-300">
                      AI Tutor is preparing your explanation...
                    </p>
                  )}
                </div>

                {/* Suggested prompts */}
                <div className="border-t border-white/10 px-5 pt-5">
                  <p className="mb-3 text-xs font-semibold text-slate-400">
                    SUGGESTED QUESTIONS
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={asking}
                        onClick={() => askTutor(suggestion)}
                        className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-300 transition hover:border-emerald-400/40 hover:text-emerald-300 disabled:opacity-40"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question input */}
                <form
                  className="p-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    askTutor();
                  }}
                >
                  {error && (
                    <p className="mb-3 text-sm text-rose-300">
                      {error}
                    </p>
                  )}

                  <div className="flex items-end gap-3 rounded-2xl border border-white/10 bg-[#193C45] p-2 focus-within:border-emerald-400/50">
                    <textarea
                      value={question}
                      onChange={(event) => setQuestion(event.target.value)}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.shiftKey
                        ) {
                          event.preventDefault();
                          askTutor();
                        }
                      }}
                      placeholder="Ask something about your study material..."
                      rows={2}
                      className="max-h-32 min-w-0 flex-1 resize-y bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"
                    />

                    <button
                      type="submit"
                      disabled={asking || !question.trim()}
                      className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#071820] transition hover:bg-emerald-400 disabled:opacity-40"
                    >
                      {asking ? "..." : "Ask →"}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Press Enter to send · Shift + Enter for a new line
                  </p>
                </form>
              </section>
            )}

            <footer className="mt-9 border-t border-white/10 py-5 text-center text-xs text-slate-500">
              GapFinder AI · Understand concepts, one question at a time.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
