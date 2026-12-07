// Rules of a practice interview. Pure and shared by the server and the chat screen.

export const TOTAL_QUESTIONS = 8;
/** A score can be given once this many questions have been answered. */
export const MIN_QUESTIONS = 6;
export const MAX_FOLLOW_UPS_PER_QUESTION = 1;

export const STAGES = [
  "Clarify the problem",
  "Market",
  "Competitors",
  "Key numbers",
  "Recommendation",
] as const;
export type Stage = (typeof STAGES)[number];

// Fixed order: clarify → market → competitors → key numbers → recommendation.
const STAGE_BY_QUESTION: readonly Stage[] = [
  "Clarify the problem",
  "Market",
  "Competitors",
  "Key numbers",
  "Key numbers",
  "Recommendation",
  "Recommendation",
  "Recommendation",
];

export function stageForQuestion(questionNumber: number): Stage {
  const index = Math.min(Math.max(questionNumber, 1), TOTAL_QUESTIONS) - 1;
  return STAGE_BY_QUESTION[index] ?? "Recommendation";
}

export type PracticeTurn = {
  role: "user" | "assistant";
  text: string;
  /** Set on interviewer turns: which of the 8 questions this turn belongs to. */
  questionNumber: number | null;
  isFollowUp: boolean;
};

export type TurnKind = "question" | "follow_up" | "final";

export type PracticeState = {
  /** Main questions asked so far (follow-ups do not count). */
  asked: number;
  followUpsOnCurrent: number;
  /** What the interviewer may do next. */
  allowedKinds: TurnKind[];
};

export function getPracticeState(history: readonly PracticeTurn[]): PracticeState {
  let asked = 0;
  let followUpsOnCurrent = 0;
  for (const turn of history) {
    if (turn.role !== "assistant" || turn.questionNumber === null) continue;
    if (turn.isFollowUp) {
      followUpsOnCurrent += 1;
    } else {
      asked = Math.max(asked, turn.questionNumber);
      followUpsOnCurrent = 0;
    }
  }

  const allowedKinds: TurnKind[] = [];
  if (asked < TOTAL_QUESTIONS) allowedKinds.push("question");
  if (asked > 0 && followUpsOnCurrent < MAX_FOLLOW_UPS_PER_QUESTION) allowedKinds.push("follow_up");
  if (asked >= MIN_QUESTIONS) allowedKinds.push("final");
  return { asked, followUpsOnCurrent, allowedKinds };
}

export type PracticeResult = {
  score: number;
  strengths: string[];
  gaps: string[];
  improve: string;
};

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.min(100, Math.max(0, Math.round(score)));
}
