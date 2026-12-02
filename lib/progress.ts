
export type StudySession = {
  id: string;
  title: string;
  date: string;
  mastery: number;
  totalQuestions: number;
  solid: number;
  partial: number;
  gaps: number;
  topics: string[];
};

const STORAGE_KEY = "gapfinder-study-progress";

export function getStudySessions(): StudySession[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed as StudySession[] : [];
  } catch {
    return [];
  }
}

export function saveStudySession(session: StudySession): void {
  if (typeof window === "undefined") return;

  const sessions = getStudySessions();

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([session, ...sessions].slice(0, 50))
  );
}

export function getStudyStats() {
  const sessions = getStudySessions();

  const assessments = sessions.length;
  const documents = new Set(sessions.map((session) => session.title)).size;

  const knowledgeScore = assessments
    ? Math.round(
        sessions.reduce((sum, session) => sum + session.mastery, 0) /
          assessments
      )
    : 0;

  const topics = new Map<string, boolean>();

  for (const session of sessions) {
    for (const topic of session.topics) {
      const alreadyMastered = topics.get(topic) ?? true;
      topics.set(topic, alreadyMastered && session.mastery >= 70);
    }
  }

  const topicsMastered = [...topics.values()].filter(Boolean).length;

  return {
    documents,
    assessments,
    knowledgeScore,
    topicsMastered,
    recentSessions: sessions.slice(0, 5),
  };
}
