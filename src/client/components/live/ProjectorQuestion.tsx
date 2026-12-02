import { msUntil } from "@hooks/useLiveQuizHost";
import type { QuizHostState } from "@schema/liveQuizSchema";
import { cn } from "@shared/utils";
import { ANSWER_LOOKS } from "./answerLooks";

interface ProjectorQuestionProps {
  state: QuizHostState;
  offsetMs: number;
  now: number;
}

/** A question: get-ready countdown, then the answers and the clock; after the reveal, how everyone answered. */
export function ProjectorQuestion({ now, offsetMs, state }: ProjectorQuestionProps) {
  const question = state.question;
  if (!question || state.position === null) return null;

  const revealed = state.status === "reveal";
  const startsIn = msUntil(state.question_started_at, offsetMs, now);
  const secondsLeft = Math.max(0, Math.ceil(msUntil(state.question_ends_at, offsetMs, now) / 1000));
  const counts = state.option_counts ?? [];
  const most = Math.max(1, ...counts);

  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="flex items-center justify-between font-redhat text-xl text-white/70">
        <span className="flex items-center gap-3">
          Question {state.position + 1} of {state.question_count}
          {question.points_multiplier === 2 && <span className="rounded-full bg-[#FFC42F] px-3 py-1 font-bold text-black">Double points</span>}
          {question.points_multiplier === 0 && <span className="rounded-full bg-white/20 px-3 py-1">No points</span>}
        </span>
        {!revealed && startsIn <= 0 && (
          <span aria-live="polite">
            {state.answered_count ?? 0} of {state.participant_count} answered
          </span>
        )}
      </div>

      <h1 className="text-center font-oswald text-5xl font-bold leading-tight md:text-7xl">{question.prompt}</h1>

      {!revealed && startsIn > 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <span className="font-oswald text-9xl font-bold">{Math.ceil(startsIn / 1000)}</span>
          <span className="font-redhat text-3xl text-white/70">Get ready…</span>
        </div>
      ) : (
        <>
          {!revealed && (
            <div className="flex items-center justify-center">
              <span
                className={cn(
                  "flex size-28 items-center justify-center rounded-full border-8 font-oswald text-5xl font-bold",
                  secondsLeft <= 5 ? "border-[#EE5637] text-[#EE5637]" : "border-white",
                )}
                role="timer"
                aria-label={`${secondsLeft} seconds left`}
              >
                {secondsLeft}
              </span>
            </div>
          )}
          <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
            {question.options.map((option, index) => {
              const look = ANSWER_LOOKS[index];
              const correct = revealed && state.correct_option === index;
              const count = counts[index] ?? 0;
              return (
                <div
                  key={look.letter}
                  className={cn(
                    "relative flex min-h-28 items-center gap-5 overflow-hidden rounded-2xl px-6 py-5 text-black transition-opacity",
                    look.className,
                    revealed && !correct && "opacity-35",
                    correct && "ring-8 ring-white",
                  )}
                >
                  <span aria-hidden className="text-4xl">
                    {look.shape}
                  </span>
                  <span className="flex-1 font-redhat text-3xl font-bold md:text-4xl">{option}</span>
                  {correct && <span className="font-oswald text-4xl font-bold">✓</span>}
                  {revealed && (
                    <span className="font-oswald text-4xl font-bold" aria-label={`${count} picked`}>
                      {count}
                    </span>
                  )}
                  {revealed && (
                    <span aria-hidden className="absolute bottom-0 left-0 h-2 bg-black/40" style={{ width: `${(count / most) * 100}%` }} />
                  )}
                </div>
              );
            })}
          </div>
          {revealed && state.explanation && (
            <p className="rounded-2xl bg-white/10 px-6 py-4 text-center font-redhat text-2xl md:text-3xl">{state.explanation}</p>
          )}
        </>
      )}
    </div>
  );
}
