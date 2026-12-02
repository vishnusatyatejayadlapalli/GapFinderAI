import type { Passage, ScoredPassage } from "./types";

const STOP = new Set(
  "a an the of to and in on for with from by is are was were be been being this that it as or at into about your their its which who what how when where who not but if then than so such also can may".split(
    " ",
  ),
);

export function tokens(value: string) {
  return (
    value
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter((word) => word.length > 2 && !STOP.has(word)) ?? []
  );
}

export function cosine(a: number[], b: number[]) {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) + 1e-10);
}

function lexicalOverlap(query: string, text: string) {
  const queryTokens = tokens(query);
  if (!queryTokens.length) return 0;
  const seen = new Set(tokens(text));
  let hits = 0;
  for (const token of queryTokens) {
    if (seen.has(token)) hits += 1;
  }
  return hits / queryTokens.length;
}

/**
 * Hybrid ranker. Cosine similarity over embeddings catches paraphrases.
 * A light lexical overlap term keeps exact course terms (TLB, FIFO, NADH)
 * from losing to a vaguely related paragraph.
 */
export function retrieve(
  queryEmbedding: number[],
  queryText: string,
  passages: Passage[],
  k = 4,
): ScoredPassage[] {
  const ranked = passages.map((passage) => {
    const semantic = cosine(queryEmbedding, passage.embedding);
    const lexical = lexicalOverlap(queryText, passage.text);
    return {
      ...passage,
      cosine: semantic,
      lexical,
      score: 0.78 * semantic + 0.22 * lexical,
    };
  });

  ranked.sort((a, b) => b.score - a.score);
  return ranked.slice(0, Math.max(1, k));
}

/**
 * Maximal marginal relevance against the centroid of the notes.
 * The first pick is the most representative passage. Later picks must add
 * something the already chosen passages do not already cover.
 */
export function selectDiverse(passages: Passage[], k: number) {
  if (passages.length <= k) return [...passages];
  const width = passages[0].embedding.length;
  const centroid = new Array<number>(width).fill(0);
  for (const passage of passages) {
    for (let i = 0; i < width; i++) centroid[i] += passage.embedding[i];
  }
  for (let i = 0; i < width; i++) centroid[i] /= passages.length;

  const selected: Passage[] = [];
  const pool = [...passages];

  while (selected.length < k && pool.length) {
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < pool.length; i++) {
      const relevance = cosine(pool[i].embedding, centroid);
      const redundancy = selected.length
        ? Math.max(...selected.map((item) => cosine(pool[i].embedding, item.embedding)))
        : 0;
      const score = selected.length ? 0.62 * relevance - 0.38 * redundancy : relevance;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    selected.push(pool.splice(bestIndex, 1)[0]);
  }

  return selected;
}

export function verdictFor(score: number): "solid" | "partial" | "gap" {
  if (score >= 80) return "solid";
  if (score >= 45) return "partial";
  return "gap";
}

export function quoteFromPassage(quote: string, passages: { id: string; text: string }[]) {
  const normalizedQuote = quote.toLowerCase().replace(/\s+/g, " ").trim();
  if (normalizedQuote.length < 12) return null;
  for (const passage of passages) {
    const normalized = passage.text.toLowerCase().replace(/\s+/g, " ");
    if (normalized.includes(normalizedQuote)) {
      return { id: passage.id, quote: quote.trim() };
    }
  }
  return null;
}

export function fallbackQuote(passage: { id: string; text: string }) {
  const sentence = passage.text.split(/(?<=[.!?])\s+/)[0]?.trim() || passage.text.trim();
  const quote = sentence.length > 280 ? `${sentence.slice(0, 277).trim()}...` : sentence;
  return { id: passage.id, quote };
}
