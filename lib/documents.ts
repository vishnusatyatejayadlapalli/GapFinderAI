export type StoredDocument = {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  uploadedAt: string;
  extractedText: string;
};

const STORAGE_KEY = "gapfinder-saved-documents";

function isStoredDocument(value: unknown): value is StoredDocument {
  if (!value || typeof value !== "object") return false;

  const doc = value as Record<string, unknown>;

  return (
    typeof doc.id === "string" &&
    typeof doc.title === "string" &&
    typeof doc.fileName === "string" &&
    typeof doc.fileType === "string" &&
    typeof doc.uploadedAt === "string" &&
    typeof doc.extractedText === "string"
  );
}

export function getDocuments(): StoredDocument[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    return Array.isArray(parsed)
      ? parsed.filter(isStoredDocument)
      : [];
  } catch {
    return [];
  }
}

export function saveDocument(
  document: Omit<StoredDocument, "id" | "uploadedAt">
): StoredDocument {
  if (typeof window === "undefined") {
    throw new Error("Documents can only be saved in the browser.");
  }

  const newDocument: StoredDocument = {
    ...document,
    id: crypto.randomUUID(),
    uploadedAt: new Date().toISOString(),
  };

  const documents = getDocuments();

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([newDocument, ...documents])
    );
  } catch {
    throw new Error(
      "Unable to save this document. Browser storage may be full."
    );
  }

  return newDocument;
}

export function deleteDocument(id: string): void {
  if (typeof window === "undefined") return;

  const updatedDocuments = getDocuments().filter(
    (document) => document.id !== id
  );

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedDocuments)
  );
}

export function getDocumentById(
  id: string
): StoredDocument | undefined {
  return getDocuments().find(
    (document) => document.id === id
  );
}