import { embedMany, generateObject } from "ai";
import { z } from "zod";
import { assertApiKey, chatModel, embeddingModel, publicError } from "@/lib/models";
import { parsePassages } from "@/lib/schema";
import { fallbackQuote, quoteFromPassage, retrieve, verdictFor } from "@/lib/retrieve";
import type { Grade, StudyAction } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const gradeSchema = z.object({
  score: z.number().min(0).max(100),
  knew: z.string(),
  gap: z.string(),
  missing: z.array(z.string()).max(4),
  quote: z.string(),
  quotePassageId: z.string(),
});

const planSchema = z.object({
  summary: z.string(),
  plan: z
    .array(
      z.object({
        topic: z.string(),
        why: z.string(),
        action: z.string(),
        passageId: z.string(),
      }),
    )
    .max(3),
});

const questionSchema = z.object({
  id: z.string(),
  topic: z.string(),
  prompt: z.string(),
  answer: z.string(),
});

function clip(value: string, max: number) {
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1).trim()}…` : trimmed;
}

export async function POST(request: Request) {
  try {
    assertApiKey();
    const body = (await request.json()) as { passages?: unknown; questions?: unknown };
    const passages = parsePassages(body.passages);
    const questions = z.array(questionSchema).min(1).max(5).parse(body.questions);

    const { embeddings } = await embedMany({
      model: embeddingModel(),
      values: questions.map((question) => question.prompt),
    });

    const retrieved = questions.map((question, index) =>
      retrieve(embeddings[index], question.prompt, passages, 4),
    );

    const grades = await Promise.all(
      questions.map(async (question, index): Promise<Grade> => {
        const evidence = retrieved[index];
        const blank = question.answer.trim().length < 2;
        const top = evidence[0];

        if (blank) {
          const quote = fallbackQuote(top);
          return {
            questionId: question.id,
            topic: question.topic,
            prompt: question.prompt,
            score: 0,
            verdict: "gap",
            knew: "",
            gap: "This was left blank, so the idea in the retrieved notes is still uncovered.",
            missing: ["No answer was given."],
            quote: quote.quote,
            quotePassageId: quote.id,
            evidence: evidence.map(toEvidence),
          };
        }

        const packet = evidence
          .map(
            (passage) =>
              `[${passage.id} | hybrid ${passage.score.toFixed(2)} | cosine ${passage.cosine.toFixed(2)} | lexical ${passage.lexical.toFixed(2)}]\n${passage.text}`,
          )
          .join("\n\n");

        const { object } = await generateObject({
          model: chatModel(),
          schema: gradeSchema,
          temperature: 0.2,
          system: `You grade a short answer against retrieved study notes. Those notes are the only answer key.
Give credit only for claims the passages support. Do not import outside knowledge, and do not mark a student wrong for omitting a fact that is not in the passages.
Score how completely the answer covers what the passages require for this question: 0 is missing or contradictory, 100 is complete and precise.
knew: one sentence on what they got right, or an empty string.
gap: one sentence naming the missing or confused idea. If the answer is strong, name the distinction they should keep sharp.
missing: up to three specific points that appear in the passages and are absent or wrong in the answer.
quote: copy 12 to 40 words verbatim from one passage. quotePassageId must be that passage's id.`,
          prompt: `Question: ${question.prompt}

Student answer:
${question.answer.trim()}

Retrieved passages:
${packet}`,
        });

        const score = Math.round(Math.min(100, Math.max(0, object.score)));
        const supported =
  quoteFromPassage(object.quote, evidence) ??
  fallbackQuote(top);

        return {
          questionId: question.id,
          topic: question.topic,
          prompt: question.prompt,
          score,
          verdict: verdictFor(score),
          knew: clip(object.knew, 280),
          gap: clip(object.gap, 320) || "The retrieved notes are only partly reflected in the answer.",
          missing: object.missing.map((item) => clip(item, 180)).filter(Boolean).slice(0, 3),
          quote: supported.quote,
          quotePassageId: supported.id,
          evidence: evidence.map(toEvidence),
        };
      }),
    );

    const mastery = Math.round(grades.reduce((sum, grade) => sum + grade.score, 0) / grades.length);
    const digest = grades
      .map(
        (grade) =>
          `${grade.questionId} | ${grade.topic} | ${grade.score}/100 | ${grade.verdict}\nGap: ${grade.gap}\nBest passage: ${grade.quotePassageId}`,
      )
      .join("\n\n");

    const { object: planObject } = await generateObject({
      model: chatModel(),
      schema: planSchema,
      temperature: 0.3,
      system: `You write a short study diagnosis from grades that were already checked against a student's notes.
Use only the topics and passage ids in the digest. Do not invent a new subject.
summary: two sentences, spoken to the student, naming the pattern of what is solid and what is thin.
plan: up to three actions, weakest gaps first. Skip items scored 80 or above unless every item is strong, in which case return one retention action.
action: a concrete way to restudy (restate a contrast aloud, recompute a quantity, explain a term without looking).
passageId: the best passage id from that grade.`,
      prompt: digest,
    });

    const knownIds = new Set(passages.map((passage) => passage.id));
    const plan: StudyAction[] = planObject.plan
      .filter((item) => item.topic.trim() && item.action.trim())
      .slice(0, 3)
      .map((item, index) => ({
        topic: clip(item.topic, 80),
        why: clip(item.why, 240),
        action: clip(item.action, 240),
        passageId: knownIds.has(item.passageId) ? item.passageId : grades[index]?.quotePassageId || grades[0].quotePassageId,
      }));

    return Response.json({
      mastery,
      summary: clip(planObject.summary, 500),
      plan,
      results: grades,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: "The check could not be read. Generate the questions again." }, { status: 400 });
    }
    return publicError(error);
  }
}

function toEvidence(passage: {
  id: string;
  text: string;
  score: number;
  cosine: number;
  lexical: number;
}) {
  return {
    id: passage.id,
    text: passage.text,
    score: round(passage.score),
    cosine: round(passage.cosine),
    lexical: round(passage.lexical),
  };
}

function round(value: number) {
  return Math.round(value * 1000) / 1000;
}
