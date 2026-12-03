import { getSupabase } from "@client/utils/supabase";
import {
  gbmEventSchema,
  libraryQuizSummarySchema,
  quizDraftSchema,
  quizHostStateSchema,
  type GbmEvent,
  type LibraryQuizSummary,
  type QuizDraft,
  type QuizHostState,
} from "@schema/liveQuizSchema";
import { z } from "zod";

// Live quiz host. Talks to the SASE app's Supabase project; the database
// enforces that only officers can write or run quizzes.

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

export type LiveSignInResult = "ok" | "invalid" | "unconfirmed";

/**
 * Sign in with an officer's SASE app account, by email or username. Emails go
 * straight to Supabase Auth; usernames go through the app's `login` function,
 * which resolves the email server-side so it is never exposed.
 */
export async function signInToLiveQuiz(identifier: string, password: string): Promise<LiveSignInResult> {
  const supabase = getSupabase();
  const cleanIdentifier = identifier.trim().toLowerCase();

  if (cleanIdentifier.includes("@")) {
    const { error } = await supabase.auth.signInWithPassword({ email: cleanIdentifier, password });
    if (!error) return "ok";
    if (error.message.toLowerCase().includes("email not confirmed")) return "unconfirmed";
    if (error.status === 429 || (error.status && error.status >= 500)) throw new Error("Couldn't sign in right now. Try again in a moment.");
    return "invalid";
  }

  const { data, error } = await supabase.functions.invoke("login", { body: { username: cleanIdentifier, password } });
  if (error) throw new Error("Couldn't sign in right now. Try again in a moment.");
  const login = z.object({ status: z.string(), access_token: z.string().optional(), refresh_token: z.string().optional() }).parse(data);
  if (login.status === "unconfirmed") return "unconfirmed";
  if (login.status !== "ok" || !login.access_token || !login.refresh_token) return "invalid";
  const { error: sessionError } = await supabase.auth.setSession({ access_token: login.access_token, refresh_token: login.refresh_token });
  fail(sessionError);
  return "ok";
}

export async function signOutOfLiveQuiz(): Promise<void> {
  await getSupabase().auth.signOut();
}

export async function fetchIsOfficer(): Promise<boolean> {
  const { data, error } = await getSupabase().rpc("is_officer");
  fail(error);
  return data === true;
}

export async function fetchGbm(eventId: string): Promise<GbmEvent | null> {
  const { data, error } = await getSupabase()
    .from("events")
    .select("id, title, starts_at, ends_at")
    .eq("id", eventId)
    .eq("type", "gbm")
    .maybeSingle();
  fail(error);
  return data ? gbmEventSchema.parse(data) : null;
}

/** Today's and upcoming GBMs, soonest first. */
export async function fetchGbms(): Promise<Array<GbmEvent>> {
  const since = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
  const { data, error } = await getSupabase()
    .from("events")
    .select("id, title, starts_at, ends_at")
    .eq("type", "gbm")
    .gte("ends_at", since)
    .order("starts_at", { ascending: true })
    .limit(12);
  fail(error);
  return z.array(gbmEventSchema).parse(data ?? []);
}

export async function fetchEventQuiz(eventId: string): Promise<QuizDraft | null> {
  const { data, error } = await getSupabase().rpc("get_event_quiz", { p_event_id: eventId });
  fail(error);
  return data ? quizDraftSchema.parse(data) : null;
}

export async function saveEventQuiz(eventId: string, draft: QuizDraft): Promise<void> {
  const parsed = quizDraftSchema.parse(draft);
  const { error } = await getSupabase().rpc("save_quiz", {
    p_event_id: eventId,
    p_title: parsed.title,
    p_questions: parsed.questions,
  });
  fail(error);
}

export async function deleteEventQuiz(eventId: string): Promise<void> {
  const { error } = await getSupabase().rpc("delete_quiz", { p_event_id: eventId });
  fail(error);
}

/** Opens the lobby, or returns the game already running for the event. */
export async function startQuizSession(eventId: string): Promise<QuizHostState> {
  const { data, error } = await getSupabase().rpc("start_quiz_session", { p_event_id: eventId });
  fail(error);
  return quizHostStateSchema.parse(data);
}

/** The live game for an event, if one is running. */
export async function fetchLiveSessionId(eventId: string): Promise<string | null> {
  const { data, error } = await getSupabase().rpc("get_live_quiz_sessions");
  fail(error);
  const rows = z.array(z.object({ session_id: z.string(), event_id: z.string() })).parse(data ?? []);
  return rows.find((row) => row.event_id === eventId)?.session_id ?? null;
}

export async function fetchHostState(sessionId: string): Promise<QuizHostState> {
  const { data, error } = await getSupabase().rpc("get_quiz_host_state", { p_session_id: sessionId });
  fail(error);
  return quizHostStateSchema.parse(data);
}

/** Moves one step from the state the host saw; a stale click changes nothing. */
export async function advanceQuizSession(state: QuizHostState): Promise<QuizHostState> {
  const { data, error } = await getSupabase().rpc("advance_quiz_session", {
    p_session_id: state.session_id,
    p_expected_status: state.status,
    p_expected_position: state.position,
  });
  fail(error);
  return quizHostStateSchema.parse(data);
}

export async function endQuizSession(sessionId: string): Promise<QuizHostState> {
  const { data, error } = await getSupabase().rpc("end_quiz_session", { p_session_id: sessionId });
  fail(error);
  return quizHostStateSchema.parse(data);
}

// Library: reusable quizzes, not tied to a GBM ------------------------------

export async function listLibraryQuizzes(): Promise<Array<LibraryQuizSummary>> {
  const { data, error } = await getSupabase().rpc("list_library_quizzes");
  fail(error);
  return z.array(libraryQuizSummarySchema).parse(data ?? []);
}

export async function fetchLibraryQuiz(quizId: string): Promise<QuizDraft | null> {
  const { data, error } = await getSupabase().rpc("get_library_quiz", { p_quiz_id: quizId });
  fail(error);
  return data ? quizDraftSchema.parse(data) : null;
}

/** Create (no id) or update a library quiz. Returns its id. */
export async function saveLibraryQuiz(quizId: string | null, draft: QuizDraft): Promise<string> {
  const parsed = quizDraftSchema.parse(draft);
  const { data, error } = await getSupabase().rpc("save_library_quiz", {
    p_quiz_id: quizId,
    p_title: parsed.title,
    p_description: parsed.description ?? null,
    p_questions: parsed.questions,
  });
  fail(error);
  return z.string().parse(data);
}

export async function deleteLibraryQuiz(quizId: string): Promise<void> {
  const { error } = await getSupabase().rpc("delete_library_quiz", { p_quiz_id: quizId });
  fail(error);
}

/** Copy a library quiz into a GBM, replacing the GBM's quiz. */
export async function applyLibraryQuizToGbm(quizId: string, eventId: string): Promise<void> {
  const { error } = await getSupabase().rpc("use_library_quiz", { p_quiz_id: quizId, p_event_id: eventId });
  fail(error);
}

/** Host a library quiz now, without a GBM. Returns the game, with its join code. */
export async function startLibraryQuizSession(quizId: string): Promise<QuizHostState> {
  const { data, error } = await getSupabase().rpc("start_library_quiz_session", { p_quiz_id: quizId });
  fail(error);
  return quizHostStateSchema.parse(data);
}

/** The game in progress for a library quiz, if any. */
export async function fetchLibraryLiveSessionId(quizId: string): Promise<string | null> {
  const { data, error } = await getSupabase().rpc("get_library_quiz_live_session", { p_quiz_id: quizId });
  fail(error);
  return z
    .string()
    .nullable()
    .parse(data ?? null);
}
