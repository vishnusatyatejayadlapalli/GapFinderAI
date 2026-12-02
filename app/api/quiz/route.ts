import { generateObject } from "ai";
import { z } from "zod";
import { assertApiKey, chatModel, publicError } from "@/lib/models";
import { parsePassages } from "@/lib/schema";
import { selectDiverse } from "@/lib/retrieve";

export const runtime = "nodejs";
export const maxDuration = 60;

const quizSchema = z.object({
  questions: z
    .array(
      z.object({
        topic: z.string(),
        prompt: z.string(),
        passageId: z.string(),
      }),
    )
    .min(1)
    .max(5),
});

export async function POST(request: Request) {
  try {
    assertApiKey();
    const body = (await request.json()) as { passages?: unknown };
    const passages = parsePassages(body.passages);
    const count = Math.min(5, passages.length);
    const sources = selectDiverse(passages, count);

    const catalog = sources
      .map((passage) => `[${passage.id}]\n${passage.text}`)
      .join("\n\n");

    const { object } = await generateObject({
      model: chatModel(),
      schema: quizSchema,
      temperature: 0.4,
      system: `You write short-answer checks for a student who studied only the passages you are given.
Each question must be answerable from its paired passage and from nothing else.
Ask for a mechanism, a distinction, a consequence, or a quantity. Never write multiple choice, true/false, or a question whose answer is yes or no.
Do not include the answer, a hint, or a quotation from the passage.
Topic labels are 2 to 5 words.`,
      prompt: `Write exactly ${sources.length} questions, one per passage, in this order:
${sources.map((passage) => passage.id).join(", ")}

The passageId field must be the id of the passage that question is about.

${catalog}`,
    });

   const generatedByPassage = new Map(
  object.questions.map((question) => [question.passageId, question])
);

const questions = sources.map((passage, index) => {
  const generated = generatedByPassage.get(passage.id);

  return {
    id: `q${index + 1}`,
    topic: generated?.topic?.trim() || `Passage ${passage.id}`,
    prompt:
      generated?.prompt?.trim() ||
      "Explain the main idea of this part of your notes in your own words.",
    passageId: passage.id,
  };
}); 

    return Response.json({
      questions,
      passageCount: passages.length,
      sourceIds: sources.map((passage) => passage.id),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: "The indexed notes were incomplete. Index them again." }, { status: 400 });
    }
    return publicError(error);
  }
}
