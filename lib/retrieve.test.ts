import assert from "node:assert/strict";
import test from "node:test";
import { chunkStudyNotes } from "./chunk";
import { SAMPLE_NOTES } from "./sample";
import { cosine, fallbackQuote, quoteFromPassage, retrieve, selectDiverse, verdictFor } from "./retrieve";
import type { Passage } from "./types";

test("sample notes split into several heading-sized passages", () => {
  const chunks = chunkStudyNotes(SAMPLE_NOTES);
  assert.ok(chunks.length >= 5, `expected several chunks, got ${chunks.length}`);
  assert.ok(chunks.every((chunk) => chunk.text.length >= 40));
  assert.equal(chunks[0].id, "p1");
  assert.match(chunks[0].text, /virtual memory/i);
});

test("cosine is 1 for identical vectors and 0 for orthogonal ones", () => {
  assert.ok(Math.abs(cosine([1, 0, 0], [1, 0, 0]) - 1) < 1e-9);
  assert.ok(Math.abs(cosine([1, 0], [0, 1])) < 1e-9);
});

test("hybrid retrieval prefers the passage that shares the rare term", () => {
  const passages: Passage[] = [
    { id: "p1", text: "The sky is wide and the weather is mild today.", embedding: [1, 0, 0] },
    { id: "p2", text: "A TLB hit finishes address translation without walking the page table.", embedding: [0.2, 0.9, 0] },
    { id: "p3", text: "Plants store energy from sunlight.", embedding: [0, 0, 1] },
  ];
  const hits = retrieve([0, 1, 0], "What does a TLB hit avoid?", passages, 2);
  assert.equal(hits[0].id, "p2");
  assert.ok(hits[0].lexical > 0);
});

test("diverse selection does not return duplicates", () => {
  const passages: Passage[] = [
    { id: "p1", text: "a", embedding: [1, 0, 0] },
    { id: "p2", text: "b", embedding: [0.99, 0.01, 0] },
    { id: "p3", text: "c", embedding: [0, 1, 0] },
    { id: "p4", text: "d", embedding: [0, 0, 1] },
  ];
  const picked = selectDiverse(passages, 3);
  assert.equal(new Set(picked.map((passage) => passage.id)).size, 3);
});

test("quotes must actually occur in a retrieved passage", () => {
  const passages = [{ id: "p2", text: "FIFO can show Belady's anomaly when frames increase." }];
  assert.equal(quoteFromPassage("This sentence was invented.", passages), null);
  assert.equal(quoteFromPassage("Belady's anomaly when frames increase.", passages)?.id, "p2");
  assert.match(fallbackQuote(passages[0]).quote, /FIFO/);
});

test("verdict bands stay tied to the score", () => {
  assert.equal(verdictFor(80), "solid");
  assert.equal(verdictFor(45), "partial");
  assert.equal(verdictFor(44), "gap");
});
