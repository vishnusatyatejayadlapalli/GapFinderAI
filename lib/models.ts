
import { createGoogleGenerativeAI } from "@ai-sdk/google";

export function assertApiKey() {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error("Missing GOOGLE_GENERATIVE_AI_API_KEY in .env.local");
  }
}

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

export function chatModel() {
  return google(
    process.env.GEMINI_CHAT_MODEL || "gemini-2.5-flash"
  );
}

export function embeddingModel() {
  return google.embedding(
    process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001"
  );
}

export function publicError(error: unknown) {
  console.error("GapFinder API error:", error);

  return Response.json(
    { error: "Something went wrong while processing your request. Please try again." },
    { status: 502 }
  );
}
