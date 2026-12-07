import { streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { CHAT_MODEL, describeAiError, interviewerInstructions } from "./ai.server";
import { fetchCaseById } from "./cases.server";
import {
  TOTAL_QUESTIONS,
  clampScore,
  getPracticeState,
  type PracticeResult,
  type PracticeTurn,
  type TurnKind,
} from "./practice";

export type PracticeReply =
  | {
      ok: true;
      kind: TurnKind;
      questionNumber: number;
      total: number;
      message: string;
      result: PracticeResult | null;
    }
  | { ok: false; error: string };

const replySchema = z.object({
  kind: z.enum(["question", "follow_up", "final"]),
  message: z.string(),
  score: z.number(),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  improve: z.string(),
});

export async function runPracticeTurn(
  caseId: string,
  history: PracticeTurn[],
): Promise<PracticeReply> {
  const caseStudy = await fetchCaseById(caseId);
  if (!caseStudy) return { ok: false, error: "This case is no longer available." };

  const state = getPracticeState(history);
  const input = history.map((turn) => ({
    role: turn.role,
    content:
      turn.role === "assistant" && turn.questionNumber !== null
        ? `[${turn.isFollowUp ? "Follow-up on question" : "Question"} ${turn.questionNumber}] ${turn.text}`
        : turn.text,
  }));
  if (input.length === 0) {
    input.push({ role: "user", content: "I'm ready. Please start the interview." });
  }

  try {
    const stream = await streamResponse({
      model: CHAT_MODEL,
      instructions: interviewerInstructions(caseStudy, state),
      input,
      text: {
        format: {
          type: "json_schema",
          name: "interviewer_turn",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["kind", "message", "score", "strengths", "gaps", "improve"],
            properties: {
              // Only the moves the interview rules allow at this point.
              kind: { type: "string", enum: state.allowedKinds },
              message: { type: "string" },
              score: { type: "number" },
              strengths: { type: "array", items: { type: "string" } },
              gaps: { type: "array", items: { type: "string" } },
              improve: { type: "string" },
            },
          },
        },
      },
    });

    let raw = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") raw += event.delta;
    }

    const parsed = replySchema.safeParse(JSON.parse(raw));
    if (!parsed.success || !state.allowedKinds.includes(parsed.data.kind)) {
      console.error("Unexpected interviewer reply", raw.slice(0, 500));
      return { ok: false, error: "The interviewer gave an unclear reply. Please try again." };
    }

    const reply = parsed.data;
    const questionNumber =
      reply.kind === "question" ? state.asked + 1 : Math.max(state.asked, 1);
    return {
      ok: true,
      kind: reply.kind,
      questionNumber,
      total: TOTAL_QUESTIONS,
      message: reply.message,
      result:
        reply.kind === "final"
          ? {
              score: clampScore(reply.score),
              strengths: reply.strengths,
              gaps: reply.gaps,
              improve: reply.improve,
            }
          : null,
    };
  } catch (error) {
    return { ok: false, error: describeAiError(error) };
  }
}
