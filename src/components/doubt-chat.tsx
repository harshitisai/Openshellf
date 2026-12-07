import { useRef, useState } from "react";
import { ShelfMark } from "@/components/brand";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";

type DoubtMessage = { id: string; role: "user" | "assistant"; text: string };
type Status = "ready" | "submitted" | "streaming";

const SUGGESTIONS = [
  "What does market size mean here?",
  "Explain unit economics with this case",
  "Which numbers matter most, and why?",
];

let nextId = 0;
const newId = () => `d${(nextId += 1)}`;

export function DoubtChat({ caseId }: { caseId: string }) {
  const [messages, setMessages] = useState<DoubtMessage[]>([]);
  const [status, setStatus] = useState<Status>("ready");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || status !== "ready") return;

    const history: DoubtMessage[] = [...messages, { id: newId(), role: "user", text: question }];
    const answerId = newId();
    setMessages(history);
    setStatus("submitted");
    setError(null);

    const abort = new AbortController();
    abortRef.current = abort;
    try {
      const response = await fetch("/api/doubt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          caseId,
          messages: history.map(({ role, text: t }) => ({ role, text: t })),
        }),
        signal: abort.signal,
      });
      if (!response.ok || !response.body) {
        const body: unknown = await response.json().catch(() => null);
        const message =
          body && typeof body === "object" && "error" in body && typeof body.error === "string"
            ? body.error
            : "The AI could not answer just now. Please try again.";
        setError(message);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setStatus("streaming");
        setMessages([...history, { id: answerId, role: "assistant", text: answer }]);
      }
      if (!answer) setError("The AI gave an empty answer. Please try again.");
    } catch (err) {
      // Stop pressed by the visitor: keep what was already written.
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError("The answer was interrupted. Please try again.");
      }
    } finally {
      abortRef.current = null;
      setStatus("ready");
      textareaRef.current?.focus();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Conversation className="min-h-0">
        <ConversationContent className="gap-5">
          {messages.length === 0 && (
            <div className="flex flex-col items-center gap-4 px-2 py-8 text-center">
              <ShelfMark className="size-12" />
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl text-foreground">Ask a doubt</h3>
                <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                  Stuck on a concept? Get a simple explanation that uses this case as the example.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void ask(suggestion)}
                    className="rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                {message.role === "assistant" ? (
                  <MessageResponse>{message.text}</MessageResponse>
                ) : (
                  <p className="whitespace-pre-wrap">{message.text}</p>
                )}
              </MessageContent>
            </Message>
          ))}

          {status === "submitted" && <Shimmer className="text-sm">Reading the case…</Shimmer>}

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-foreground">
              {error}
            </p>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border p-3">
        <PromptInput onSubmit={(message) => void ask(message.text ?? "")}>
          <PromptInputTextarea
            ref={textareaRef}
            placeholder="Ask about a concept or a number in this case…"
            aria-label="Your doubt"
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} onStop={() => abortRef.current?.abort()} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
