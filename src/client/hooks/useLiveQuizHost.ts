import {
  advanceQuizSession,
  endQuizSession,
  fetchHostState,
  fetchLibraryLiveSessionId,
  fetchLiveSessionId,
  startLibraryQuizSession,
  startQuizSession,
} from "@client/api/liveQuiz";
import type { QuizHostState } from "@schema/liveQuizSchema";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

/** Host state plus how far the server clock is from this laptop's. */
export type HostView = QuizHostState & { offsetMs: number };

const POLL_MS = 1000;
/** Reveal this long after time runs out, so the server's 1s grace has passed. */
const REVEAL_AFTER_MS = 1500;

/** A clock that ticks a few times a second, for countdowns. */
export function useNow(intervalMs = 250) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export const msUntil = (iso: string | null, offsetMs: number, now: number) => (iso ? Date.parse(iso) - (now + offsetMs) : 0);

// The server clock estimate from the quickest request so far, per game. A slow
// request can be off by half its round trip, so re-syncing on every poll made
// the countdown jump.
const clockSync = new Map<string, { offsetMs: number; roundTripMs: number }>();

async function fetchHostView(sessionId: string): Promise<HostView> {
  const sentAt = Date.now();
  const state = await fetchHostState(sessionId);
  const receivedAt = Date.now();
  const best = clockSync.get(sessionId);
  if (state.server_now && (!best || receivedAt - sentAt <= best.roundTripMs)) {
    clockSync.set(sessionId, { offsetMs: Date.parse(state.server_now) - (sentAt + receivedAt) / 2, roundTripMs: receivedAt - sentAt });
  }
  return { ...state, offsetMs: clockSync.get(sessionId)?.offsetMs ?? 0 };
}

/**
 * Runs a live quiz from the projector. Polls the host state once a second and,
 * with auto-reveal on, reveals each question when time is up or everyone has
 * answered. Every other step waits for the host.
 */
export type HostTarget = { eventId: string } | { quizId: string } | null;

export function useLiveQuizHost(target: HostTarget) {
  const queryClient = useQueryClient();
  const [autoReveal, setAutoReveal] = useState(true);
  // A GBM's game, or a library quiz hosted on its own (null: nothing to host yet).
  const sessionKey = !target
    ? ["live-quiz-session", null]
    : "eventId" in target
      ? ["live-quiz-session", target.eventId]
      : ["live-quiz-session", "quiz", target.quizId];

  const liveSession = useQuery({
    queryKey: sessionKey,
    queryFn: () => (!target ? null : "eventId" in target ? fetchLiveSessionId(target.eventId) : fetchLibraryLiveSessionId(target.quizId)),
    enabled: Boolean(target),
  });
  // Stays on the game this host started or advanced, even after it ends, so
  // the final results stay on screen until the host leaves them.
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const sessionId = pinnedId ?? liveSession.data ?? null;

  const host = useQuery({
    queryKey: ["live-quiz-host", sessionId],
    queryFn: () => (sessionId ? fetchHostView(sessionId) : Promise.reject(new Error("No live quiz"))),
    enabled: Boolean(sessionId),
    refetchInterval: (query) => (query.state.data?.status === "ended" ? false : POLL_MS),
    refetchIntervalInBackground: true,
  });
  const state = host.data ?? null;

  const keep = (next: QuizHostState) => {
    setPinnedId(next.session_id);
    void queryClient.invalidateQueries({ queryKey: ["live-quiz-host", next.session_id] });
  };

  const start = useMutation({
    mutationFn: () => {
      if (!target) throw new Error("Save the quiz first.");
      return "eventId" in target ? startQuizSession(target.eventId) : startLibraryQuizSession(target.quizId);
    },
    onSuccess: keep,
  });
  const advance = useMutation({ mutationFn: (current: QuizHostState) => advanceQuizSession(current), onSuccess: keep });
  const end = useMutation({ mutationFn: (id: string) => endQuizSession(id), onSuccess: keep });

  /** Leave the final results and go back to the editor. */
  const dismiss = () => {
    setPinnedId(null);
    queryClient.setQueryData(sessionKey, null);
  };

  // Auto-reveal, once per question.
  const revealedRef = useRef<number | null>(null);
  const now = useNow(250);
  useEffect(() => {
    if (!autoReveal || !state || state.status !== "question" || state.position === null) return;
    if (revealedRef.current === state.position || advance.isPending) return;
    const remaining = msUntil(state.question_ends_at, state.offsetMs, now);
    const started = msUntil(state.question_started_at, state.offsetMs, now) <= 0;
    const everyoneAnswered = state.participant_count > 0 && (state.answered_count ?? 0) >= state.participant_count;
    if (remaining < -REVEAL_AFTER_MS || (started && everyoneAnswered)) {
      revealedRef.current = state.position;
      advance.mutate(state);
    }
  }, [advance, autoReveal, now, state]);

  const error = liveSession.error ?? host.error ?? start.error ?? advance.error ?? end.error;

  return {
    state,
    now,
    loading: (Boolean(target) && liveSession.isLoading) || (Boolean(sessionId) && host.isLoading),
    error: error instanceof Error ? error.message : null,
    autoReveal,
    setAutoReveal,
    start: () => start.mutate(),
    next: () => state && advance.mutate(state),
    end: () => state && end.mutate(state.session_id),
    dismiss,
    busy: start.isPending || advance.isPending || end.isPending,
  };
}
