// The shapes of the questions, as written by the tutor in the lessons repo (schema/quiz.schema.json).

export type QuestionType = "true_false" | "multiple_choice" | "fill_blank" | "open";

type Base = {
  /** Unique across all sources: "<lesson id>#<question id>", e.g. "cs/web-development/cors#q3" */
  id: string;
  question: string;
  explanation: string;
  /** Optional picture: one self-contained inline <svg> */
  figure?: string;
  subject: string;
  topic: string;
  /** Title of the lesson (or bank section) the question comes from */
  lessonTitle: string;
  /** Link to read the lesson, if there is one */
  source?: string;
};

export type Question =
  | (Base & { type: "true_false"; answer: boolean })
  | (Base & { type: "multiple_choice"; options: string[]; answer: number })
  | (Base & { type: "fill_blank"; answer: string; accept: string[] })
  | (Base & { type: "open"; answer: string });

/** One entry of quizzes.json on the lessons site */
export type ManifestEntry = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  created?: string;
  questions: number;
  quiz: string;
  page: string;
};

export type Manifest = {
  version: number;
  subjects: Record<string, string>;
  quizzes: ManifestEntry[];
};
