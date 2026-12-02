
import { embedMany } from "ai";
import { chunkStudyNotes } from "@/lib/chunk";
import { assertApiKey, embeddingModel, publicError } from "@/lib/models";

export const runtime = "nodejs";
export const maxDuration = 60;

const MIN_CHARS = 400;
const MAX_CHARS = 24_000;

export async function POST(request: Request) {
  try {
    assertApiKey();

    const body: unknown = await request.json();

    const text =
      body !== null &&
      typeof body === "object" &&
      "text" in body &&
      typeof body.text === "string"
        ? body.text.trim()
        : "";

    if (text.length < MIN_CHARS) {
      return Response.json(
        {
          error: `Paste at least ${MIN_CHARS} characters of notes so there is something to retrieve.`,
        },
        { status: 400 },
      );
    }

    if (text.length > MAX_CHARS) {
      return Response.json(
        {
          error: `Notes are too long. Keep a single sitting under ${MAX_CHARS.toLocaleString()} characters.`,
        },
        { status: 400 },
      );
    }

    const chunks = chunkStudyNotes(text);

    if (!chunks.length) {
      return Response.json(
        { error: "Could not find any usable passages in those notes." },
        { status: 400 },
      );
    }

    const { embeddings } = await embedMany({
      model: embeddingModel(),
      values: chunks.map((chunk) => chunk.text),
    });

    if (embeddings.length !== chunks.length) {
      throw new Error(
        "Embedding service returned an unexpected number of vectors.",
      );
    }

    const passages = chunks.map((chunk, index) => ({
      id: chunk.id,
      text: chunk.text,
      embedding: embeddings[index],
    }));

    return Response.json({
      passages,
      embeddingModel:
        process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
    });
  } catch (error) {
    return publicError(error);
  }
}
