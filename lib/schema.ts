import { z } from "zod";

export const passageSchema = z.object({
  id: z.string().min(1).max(24),
  text: z.string().min(1).max(5000),
  embedding: z.array(z.number()).min(8).max(3072),
});

export const passagesSchema = z
  .array(passageSchema)
  .min(1)
  .max(48)
  .superRefine((passages, ctx) => {
    const width = passages[0]?.embedding.length ?? 0;
    passages.forEach((passage, index) => {
      if (passage.embedding.length !== width) {
        ctx.addIssue({
          code: "custom",
          message: `Passage ${index + 1} has a different embedding size.`,
          path: [index, "embedding"],
        });
      }
    });
  });

export function parsePassages(value: unknown) {
  return passagesSchema.parse(value);
}
