import { createFileRoute } from "@tanstack/react-router";
import { streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { CHAT_MODEL, describeAiError, doubtInstructions } from "@/lib/ai.server";
import { fetchCaseById } from "@/lib/cases.server";

const bodySchema = z.object({
  caseId: z.string().uuid(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().min(1).max(4000) }))
    .min(1)
    .max(40),
});

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// Called by the "Ask a doubt" chat on the case page. Streams the answer as plain text.
export const Route = createFileRoute("/api/doubt")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return jsonError("Invalid request", 400);

        const caseStudy = await fetchCaseById(parsed.data.caseId);
        if (!caseStudy) return jsonError("This case is no longer available.", 404);

        let stream;
        try {
          stream = await streamResponse({
            model: CHAT_MODEL,
            instructions: doubtInstructions(caseStudy),
            input: parsed.data.messages.map((m) => ({ role: m.role, content: m.text })),
          });
        } catch (error) {
          return jsonError(describeAiError(error), 502);
        }

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  controller.enqueue(encoder.encode(event.delta));
                }
              }
              controller.close();
            } catch (error) {
              describeAiError(error);
              controller.error(error);
            }
          },
        });

        return new Response(body, {
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
        });
      },
    },
  },
});
