import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { runPracticeTurn } from "./practice.server";

const turnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().min(1).max(4000),
  questionNumber: z.number().int().min(1).max(8).nullable(),
  isFollowUp: z.boolean(),
});

// Public on purpose: visitors practise without an account (no public accounts in version 1).
export const practiceTurn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        caseId: z.string().uuid(),
        history: z.array(turnSchema).max(40),
      })
      .refine(
        (v) => v.history.length === 0 || v.history[v.history.length - 1]?.role === "user",
        "The last turn must be the candidate's answer",
      )
      .parse(d),
  )
  .handler(async ({ data }) => runPracticeTurn(data.caseId, data.history));
