import { describe, expect, it } from "vitest";
import { clampScore, getPracticeState, stageForQuestion, type PracticeTurn } from "@/lib/practice";

const q = (n: number): PracticeTurn => ({ role: "assistant", text: "q", questionNumber: n, isFollowUp: false });
const f = (n: number): PracticeTurn => ({ role: "assistant", text: "f", questionNumber: n, isFollowUp: true });
const a: PracticeTurn = { role: "user", text: "a", questionNumber: null, isFollowUp: false };
const answered = (count: number) => Array.from({ length: count }, (_, i) => [q(i + 1), a]).flat();

describe("practice interview rules", () => {
  it("opens with a question, never a follow-up or a score", () => {
    expect(getPracticeState([]).allowedKinds).toEqual(["question"]);
  });

  it("asks in the order clarify, market, competitors, key numbers, recommendation", () => {
    const stages = [1, 2, 3, 4, 5, 6, 7, 8].map(stageForQuestion);
    expect([...new Set(stages)]).toEqual([
      "Clarify the problem",
      "Market",
      "Competitors",
      "Key numbers",
      "Recommendation",
    ]);
  });

  it("gives a score only after 6 questions", () => {
    expect(getPracticeState(answered(5)).allowedKinds).not.toContain("final");
    expect(getPracticeState(answered(6)).allowedKinds).toContain("final");
  });

  it("asks no more than 8 questions", () => {
    const state = getPracticeState(answered(8));
    expect(state.asked).toBe(8);
    expect(state.allowedKinds).not.toContain("question");
    expect(state.allowedKinds).toContain("final");
  });

  it("challenges a vague answer with one follow-up, which does not count as a question", () => {
    expect(getPracticeState([q(1), a]).allowedKinds).toContain("follow_up");
    const afterFollowUp = getPracticeState([q(1), a, f(1), a]);
    expect(afterFollowUp.asked).toBe(1);
    expect(afterFollowUp.allowedKinds).toEqual(["question"]);
  });

  it("keeps the score between 0 and 100", () => {
    expect(clampScore(140)).toBe(100);
    expect(clampScore(-5)).toBe(0);
    expect(clampScore(72.4)).toBe(72);
  });
});
