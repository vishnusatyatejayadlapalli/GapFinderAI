export type Passage = {
  id: string;
  text: string;
  embedding: number[];
};

export type ScoredPassage = Passage & {
  score: number;
  cosine: number;
  lexical: number;
};

export type Question = {
  id: string;
  topic: string;
  prompt: string;
  passageId: string;
};

export type Evidence = {
  id: string;
  text: string;
  score: number;
  cosine: number;
  lexical: number;
};

export type Grade = {
  questionId: string;
  topic: string;
  prompt: string;
  score: number;
  verdict: "solid" | "partial" | "gap";
  knew: string;
  gap: string;
  missing: string[];
  quote: string;
  quotePassageId: string;
  evidence: Evidence[];
};

export type StudyAction = {
  topic: string;
  why: string;
  action: string;
  passageId: string;
};

export type Report = {
  mastery: number;
  summary: string;
  plan: StudyAction[];
  results: Grade[];
};
