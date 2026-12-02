# GapFinder

Students can reread notes for hours and still not know which ideas would fall apart on an exam. GapFinder is a study check for that moment. You paste what you actually studied. The app asks short questions from different parts of those notes, then grades each answer **only against passages it retrieves from your notes**. A fluent answer that is not in the material is not treated as evidence you know it. A gap is shown with a quote from the passage you missed, and you can ask for a short reteach drawn from those same notes.

The user is a student revising from their own lecture notes, chapter summaries, or markdown exports. The job is not a general tutor and not a chatbot over a textbook corpus. The notes the student brings are the entire knowledge base for that sitting.

## RAG pipeline

Retrieval is the answer key. Question writing, grading, and reteaching all run on passages selected from the student's index. The language model is not allowed to silently substitute its own memory of the subject.

### Ingestion

`POST /api/ingest` accepts pasted text or an uploaded `.txt` / `.md` file (read in the browser, sent as text). Notes shorter than 400 characters are rejected. The cap is 24,000 characters so one study sitting stays cheap and specific.

There is no separate document database. After embedding, the passage index lives in the browser and is sent back with later requests. That keeps the deployment stateless, leaves the notes on the student's machine between requests, and avoids standing up a vector database for a personal, short-lived study set.

### Chunking

`lib/chunk.ts` splits on blank lines, keeps a markdown heading attached to the paragraph under it, and packs sections up to about 900 characters. A section longer than 1,400 characters is split on sentences. Adjacent chunks share roughly 160 characters of overlap, snapped to a word boundary.

Why this and not a token window or a semantic chunker: exam notes are already written in small sections, and the failure mode that matters is losing a definition that sits on a boundary. Heading-aware packing preserves those sections. Overlap is enough to cover the boundary. A semantic chunker would add another model call before the student sees a question, for a gain that is small on notes that already have paragraph breaks.

### Embeddings

Each passage is embedded with the Vercel AI SDK `embedMany` and OpenAI `text-embedding-3-small` (override with `OPENAI_EMBEDDING_MODEL`). The same model embeds each question at grade time, and embeds the gap text before a reteach.

`text-embedding-3-small` is accurate enough for a few dozen short study passages, and it is cheap enough to run on every check. A larger embedding model would change the ranking only at the margins here, because the collection is small and we also use a lexical signal.

### Retrieval

`lib/retrieve.ts` ranks every passage. The score is `0.78 * cosine + 0.22 * lexical overlap` on content words. Cosine catches a paraphrased question ("what happens when memory is overcommitted") even when the notes say "thrashing". The lexical term keeps exact course words such as TLB, FIFO, and NADH from losing to a vaguely nearby paragraph. With a collection this small, searching all passages is simpler and more predictable than an approximate nearest-neighbor index.

Question selection uses maximal marginal relevance against the centroid of the notes. The first passage is the most representative. Each later passage is chosen to be central but unlike the ones already picked, so five questions do not all come from the first heading.

At grade time the **question** is the query, not the student's answer. The answer key should be the passages that the question is about. Embedding the answer would retrieve whatever the student happened to mention, including a confident detour, and then grade them against the wrong section.

Top 4 passages are passed into grading. Top 3 are passed into a reteach. The UI can open the ranked list with hybrid, cosine, and lexical scores.

### Generation

All generation goes through the Vercel AI SDK (`generateObject` and `streamText`) and `@ai-sdk/openai`. The default chat model is `gpt-4o-mini` (`OPENAI_CHAT_MODEL`).

1. **Questions.** One structured call writes a single short-answer question per selected passage. The server then pins each question to the passage id it actually sent, so a drifted id from the model cannot point at the wrong section.
2. **Grades.** One structured call per question. The model sees only the retrieved passages and must quote 12–40 words. The server checks that the quote actually occurs in a retrieved passage (whitespace-normalized). If it does not, the quote is replaced with a sentence from the top passage. Scores are clamped, and the label (solid / partial / gap) is derived from the score so the badge cannot disagree with the number.
3. **Study plan.** A second structured call sees only the grades (topic, score, gap, passage id), not the raw notes, and orders the weakest items.
4. **Reteach.** `streamText` explains that gap from a fresh retrieval of the question plus the gap description. The explanation streams into the gap card.

Blank answers skip the grader and are scored as a gap, still with a retrieved quote, so an empty box does not burn a grading call and does not look like a model failure.

## Architecture

```
Browser                          Next.js route handlers              OpenAI via AI SDK
───────                          ──────────────────────              ─────────────────
notes ─────────────────────────► /api/ingest
                                   chunk → embedMany ───────────────► embeddings
                                 ◄─ passages + vectors

passages ──────────────────────► /api/quiz
                                   MMR select → generateObject ─────► questions
                                 ◄─ questions (no answers)

answers + passages ────────────► /api/assess
                                   embedMany(questions)
                                   hybrid retrieve top 4
                                   generateObject per answer ──────► grades
                                   generateObject study plan
                                 ◄─ mastery, plan, cited gaps

gap + passages ────────────────► /api/reteach
                                   embed(gap) → retrieve top 3
                                   streamText ──────────────────────► streamed explanation
```

The index is held in React state for the session. Refreshing starts over. That is a product limit, not an accident: a study check is a sitting, and the vectors are only useful with the notes that produced them.

## Run locally

```bash
npm install
cp .env.example .env.local   # then set OPENAI_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). "Load sample notes" fills a virtual-memory lecture so you can try the full loop. `npm test` checks chunking, cosine, hybrid ranking, diverse selection, and quote verification without calling the API.

## Deploy

The app is a standard Next.js project. On Vercel, set `OPENAI_API_KEY` (and the optional model overrides) in the project environment. No database or extra service is required.

```bash
npx vercel
```

## Trade-offs and what I would do next

- **No vector database.** Exact search over a few dozen passages is the right tool, and it makes ranking easy to show in the UI. It will not scale to a semester of textbooks. Next step: persist a study set per user in Postgres with `pgvector`, and keep hybrid search.
- **The index is re-uploaded on every call.** Simple and private, but a long note set means a large JSON body because the embeddings travel with the text. A server-side session store (or storing vectors and sending only an id) would shrink that.
- **One grader call per question, in parallel.** Smaller prompts mix up passages less than one giant prompt. The cost is several model calls per check. A batch API would be cheaper for a classroom deployment.
- **No cross-encoder reranker.** The lexical blend is a cheap stand-in. On messy notes I would rerank the top 10 with a small cross-encoder before grading.
- **Text and markdown only.** PDF and slide decks are how a lot of students actually study. I would add a parser next, then keep the same chunk and retrieve path.
- **Short answers only.** They expose gaps that multiple choice hides. They are also slower to mark and depend on the grader following the "passages are the only key" instruction. The quote check catches invented evidence; it does not catch a generous score. I would sample graded items against a small human-labeled set before trusting the number in a real course.
- **English, one sitting, no accounts.** Fine for the check itself. A real study loop would remember which gaps came back the next week.
