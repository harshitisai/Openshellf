import { useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { RotateCcw } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { practiceTurn } from "@/lib/practice.functions";
import {
  TOTAL_QUESTIONS,
  stageForQuestion,
  type PracticeResult,
  type PracticeTurn,
} from "@/lib/practice";

type ChatTurn = PracticeTurn & { id: string };

let nextId = 0;
const newId = () => `p${(nextId += 1)}`;

export function PracticeChat({ caseId, caseTitle }: { caseId: string; caseTitle: string }) {
  const askInterviewer = useServerFn(practiceTurn);
  const hydrated = useHydrated();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [question, setQuestion] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function request(history: ChatTurn[]) {
    setBusy(true);
    setError(null);
    try {
      const reply = await askInterviewer({
        data: {
          caseId,
          history: history.map(({ role, text, questionNumber, isFollowUp }) => ({
            role,
            text,
            questionNumber,
            isFollowUp,
          })),
        },
      });
      if (!reply.ok) {
        setError(reply.error);
        return;
      }
      setQuestion(reply.questionNumber);
      setTurns([
        ...history,
        {
          id: newId(),
          role: "assistant",
          text: reply.message,
          questionNumber: reply.kind === "final" ? null : reply.questionNumber,
          isFollowUp: reply.kind === "follow_up",
        },
      ]);
      if (reply.result) setResult(reply.result);
    } catch {
      setError("Could not reach the interviewer. Check your connection and try again.");
    } finally {
      setBusy(false);
      textareaRef.current?.focus();
    }
  }

  function submitAnswer(text: string) {
    const answer = text.trim();
    if (!answer || busy || result) return;
    const history: ChatTurn[] = [
      ...turns,
      { id: newId(), role: "user", text: answer, questionNumber: null, isFollowUp: false },
    ];
    setTurns(history);
    void request(history);
  }

  function restart() {
    setTurns([]);
    setResult(null);
    setError(null);
    setQuestion(0);
  }

  const started = turns.length > 0 || busy;
  const lastIsUser = turns[turns.length - 1]?.role === "user";

  if (!started && !error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <ShelfMark className="size-12" />
        <div className="space-y-1.5">
          <h3 className="font-display text-2xl text-foreground">Practice interview</h3>
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">
            An AI interviewer asks up to {TOTAL_QUESTIONS} questions on “{caseTitle}”, one at a time,
            then scores you out of 100.
          </p>
        </div>
        <Button size="lg" disabled={!hydrated} onClick={() => void request([])}>
          Start practice
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-border px-4 py-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="font-medium text-foreground" data-testid="practice-progress">
            {result
              ? "Interview complete"
              : question > 0
                ? `Question ${question} of ${TOTAL_QUESTIONS}`
                : "Getting started"}
          </p>
          <p className="truncate text-muted-foreground">
            {result ? `${question} questions` : question > 0 ? stageForQuestion(question) : ""}
          </p>
        </div>
        <Progress
          className="mt-2 h-1.5"
          value={result ? 100 : (question / TOTAL_QUESTIONS) * 100}
          aria-label="Interview progress"
        />
      </div>

      <Conversation className="min-h-0">
        <ConversationContent className="gap-5">
          {turns.map((turn) => (
            <Message key={turn.id} from={turn.role}>
              <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                {turn.role === "assistant" ? (
                  <>
                    {turn.isFollowUp && (
                      <span className="text-xs font-medium uppercase tracking-wide text-accent-foreground">
                        Follow-up
                      </span>
                    )}
                    <MessageResponse>{turn.text}</MessageResponse>
                  </>
                ) : (
                  <p className="whitespace-pre-wrap">{turn.text}</p>
                )}
              </MessageContent>
            </Message>
          ))}

          {busy && <Shimmer className="text-sm">Interviewer is thinking…</Shimmer>}

          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-foreground">
              <p>{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => void request(lastIsUser ? turns : [])}
              >
                Try again
              </Button>
            </div>
          )}

          {result && <ScoreCard result={result} onRestart={restart} />}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {!result && (
        <div className="border-t border-border p-3">
          <PromptInput onSubmit={(message) => submitAnswer(message.text ?? "")}>
            <PromptInputTextarea
              ref={textareaRef}
              placeholder="Type your answer…"
              aria-label="Your answer"
              disabled={busy && turns.length === 0}
            />
            <PromptInputFooter className="justify-end">
              <PromptInputSubmit
                status={busy ? "submitted" : "ready"}
                disabled={busy || Boolean(error)}
                aria-label="Send answer"
              />
            </PromptInputFooter>
          </PromptInput>
        </div>
      )}
    </div>
  );
}

function ScoreCard({ result, onRestart }: { result: PracticeResult; onRestart: () => void }) {
  return (
    <section
      aria-label="Your score"
      className="rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)"
    >
      <div className="flex items-end gap-2">
        <span className="font-display text-6xl leading-none text-primary" data-testid="practice-score">
          {result.score}
        </span>
        <span className="pb-1.5 text-sm text-muted-foreground">out of 100</span>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <FeedbackList title="Strengths" items={result.strengths} />
        <FeedbackList title="Gaps" items={result.gaps} />
      </div>
      <div className="mt-5 rounded-lg bg-accent p-3.5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
          One thing to improve
        </h4>
        <p className="mt-1 text-sm text-foreground">{result.improve}</p>
      </div>
      <Button variant="outline" className="mt-5" onClick={onRestart}>
        <RotateCcw />
        Practice again
      </Button>
    </section>
  );
}

function FeedbackList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h4>
      <ul className="mt-2 space-y-1.5 text-sm text-foreground">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
