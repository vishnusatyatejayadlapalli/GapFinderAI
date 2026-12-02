
const TARGET = 900;
const HARD_MAX = 1400;
const OVERLAP = 160;

function tailOverlap(value: string) {
  const trimmed = value.trim();

  if (trimmed.length <= OVERLAP) return trimmed;

  const slice = trimmed.slice(-OVERLAP);
  const space = slice.search(/\s/);

  return (space >= 0 ? slice.slice(space + 1) : slice).trim();
}

function normalize(raw: string) {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

function isHeadingBlock(block: string) {
  return /^#{1,3}\s+\S/.test(block) &&
    !block.includes("\n") &&
    block.length < 100;
}

/** Group markdown headings with the paragraph that follows them. */
function blocksWithHeadings(text: string) {
  const raw = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  const blocks: string[] = [];

  for (const block of raw) {
    const previous = blocks[blocks.length - 1];

    if (previous && isHeadingBlock(previous)) {
      blocks[blocks.length - 1] = `${previous}\n\n${block}`;
    } else {
      blocks.push(block);
    }
  }

  return blocks;
}

function splitSentences(block: string) {
  const parts = block.split(/(?<=[.!?])\s+/).filter(Boolean);
  return parts.length > 1 ? parts : [block];
}

/** Split exceptionally long text into smaller pieces without losing content. */
function splitLongText(value: string, maxLength: number): string[] {
  const parts: string[] = [];
  let remaining = value.trim();

  while (remaining.length > maxLength) {
    let splitAt = remaining.lastIndexOf(" ", maxLength);

    if (splitAt < maxLength * 0.5) {
      splitAt = maxLength;
    }

    parts.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) parts.push(remaining);

  return parts;
}

/**
 * Heading-aware character chunking with overlap.
 * Study notes are packed into passages of approximately 900 characters.
 * Long sections are split at sentence boundaries where possible.
 */
export function chunkStudyNotes(
  raw: string,
): { id: string; text: string }[] {
  const text = normalize(raw);

  if (!text) return [];

  const packed: string[] = [];
  let current = "";

  const commit = (value: string) => {
    const trimmed = value.trim();

    if (trimmed.length >= 40) {
      packed.push(trimmed);
    }
  };

  const appendSentences = (block: string) => {
    let buffer = "";

    for (const sentence of splitSentences(block)) {
      const pieces =
        sentence.length > HARD_MAX
          ? splitLongText(sentence, TARGET)
          : [sentence];

      for (const piece of pieces) {
        const candidate = buffer
          ? `${buffer} ${piece}`
          : piece;

        if (candidate.length > TARGET && buffer.length >= 40) {
          commit(buffer);

          const overlap = tailOverlap(buffer);
          buffer = `${overlap} ${piece}`.trim();
        } else {
          buffer = candidate;
        }
      }
    }

    if (buffer.trim()) {
      commit(buffer);
    }
  };

  for (const block of blocksWithHeadings(text)) {
    if (block.length > HARD_MAX) {
      if (current) {
        commit(current);
      }

      current = "";
      appendSentences(block);
      continue;
    }

    const next = current
      ? `${current}\n\n${block}`
      : block;

    if (next.length > TARGET && current.length >= 40) {
      commit(current);

      const overlap = tailOverlap(current);

      current = overlap
        ? `${overlap}\n\n${block}`
        : block;
    } else {
      current = next;
    }
  }

  if (current.trim().length >= 40) {
    commit(current);
  } else if (current.trim() && packed.length) {
    packed[packed.length - 1] =
      `${packed[packed.length - 1]}\n\n${current.trim()}`;
  } else if (current.trim()) {
    packed.push(current.trim());
  }

  return packed.map((chunk, index) => ({
    id: `p${index + 1}`,
    text: chunk,
  }));
}
