import { embed, streamText } from "ai";
import { z } from "zod";
import { assertApiKey, chatModel, embeddingModel, publicError } from "@/lib/models";
import { parsePassages } from "@/lib/schema";
import { retrieve } from "@/lib/retrieve";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    assertApiKey();
    const body = (await request.json()) as {
      passages?: unknown;
      question?: unknown;
      gap?: unknown;
      topic?: unknown;
    };
    const passages = parsePassages(body.passages);
    const question = z.string().min(1).max(800).parse(body.question);
    const gap = z.string().min(1).max(500).parse(body.gap);
    const topic = z.string().min(1).max(80).parse(body.topic);

    const { embedding } = await embed({
      model: embeddingModel(),
      value: `${question}\n${gap}`,
    });
    const evidence = retrieve(embedding, `${question} ${gap}`, passages, 3);
    const packet = evidence.map((passage) => `[${passage.id}]\n${passage.text}`).join("\n\n");

    const result = streamText({
      model: chatModel(),
      temperature: 0.4,
      system: `You reteach one gap from a student's own notes. Use only the retrieved passages.
Start from the misunderstanding, then teach the missing idea in plain language, then end with a single question the student can answer without looking.
Do not mention passages, retrieval, or scores. Write about 160 to 220 words. No headings or bullet lists.`,
      prompt: `Topic: ${topic}
Question they missed: ${question}
What is missing: ${gap}

Retrieved notes:
${packet}`,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: "That gap could not be reteached. Run the check again." }, { status: 400 });
    }
    return publicError(error);
  }
}
