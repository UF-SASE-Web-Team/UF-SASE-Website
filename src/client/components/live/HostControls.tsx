import type { QuizHostState } from "@schema/liveQuizSchema";
import { Button } from "@ui/button";

interface HostControlsProps {
  state: QuizHostState;
  busy: boolean;
  autoReveal: boolean;
  onAutoRevealChange: (on: boolean) => void;
  onNext: () => void;
  onEnd: () => void;
  onDone: () => void;
}

const nextLabel = (state: QuizHostState) => {
  switch (state.status) {
    case "lobby":
      return "Start first question";
    case "question":
      return "Reveal answer";
    case "reveal":
      return state.position === state.question_count - 1 ? "Show final results" : "Show leaderboard";
    case "leaderboard":
      return "Next question";
    default:
      return null;
  }
};

/** The host's controls, along the bottom of the projector view. */
export function HostControls({ autoReveal, busy, onAutoRevealChange, onDone, onEnd, onNext, state }: HostControlsProps) {
  const label = nextLabel(state);
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  return (
    <div className="flex flex-wrap items-center gap-4 border-t border-white/20 bg-black/30 px-6 py-4 font-redhat">
      {/* The lobby already shows the player count and join code, large. */}
      {state.status !== "lobby" && (
        <span className="text-white/70">
          {state.participant_count} {state.participant_count === 1 ? "player" : "players"}
        </span>
      )}
      {state.join_code && state.status !== "ended" && state.status !== "lobby" && (
        <span className="text-white/70">
          Join code <span className="font-oswald text-xl font-bold tracking-widest text-white">{state.join_code}</span>
        </span>
      )}
      <label className="flex items-center gap-2 text-white/80">
        <input type="checkbox" className="size-4" checked={autoReveal} onChange={(event) => onAutoRevealChange(event.target.checked)} />
        Reveal automatically when time is up
      </label>
      <div className="ml-auto flex gap-3">
        <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={toggleFullscreen}>
          Full screen
        </Button>
        {state.status !== "ended" && (
          <Button
            variant="ghost"
            className="text-white hover:bg-white/10 hover:text-white"
            disabled={busy}
            onClick={() => {
              if (window.confirm("End the quiz for everyone?")) onEnd();
            }}
          >
            End quiz
          </Button>
        )}
        {state.status === "ended" && (
          <Button className="bg-white px-8 text-[#141B4B] hover:bg-white/90" onClick={onDone}>
            Back to quiz editor
          </Button>
        )}
        {label && (
          <Button className="bg-white px-8 text-[#141B4B] hover:bg-white/90" disabled={busy} onClick={onNext}>
            {label}
          </Button>
        )}
      </div>
    </div>
  );
}
