import { getSupabase } from "@client/utils/supabase";
import { gbmEventSchema, quizDraftSchema, quizHostStateSchema, type GbmEvent, type QuizDraft, type QuizHostState } from "@schema/liveQuizSchema";
import { z } from "zod";

// Live quiz host. Talks to the SASE app's Supabase project; the database
// enforces that only officers can write or run quizzes.

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

/** Sign in with an app email, or a username via the app's login function. */
export async function signInToLiveQuiz(identifier: string, password: string): Promise<void> {
  const supabase = getSupabase();
  const login = identifier.trim();
  if (login.includes("@")) {
    const { error } = await supabase.auth.signInWithPassword({ email: login, password });
    if (error) throw new Error(error.status === 400 ? "Wrong email or password." : error.message);
    return;
  }
  const { data, error } = await supabase.functions.invoke("login", { body: { username: login, password } });
  if (error) throw new Error("Couldn't sign in. Try your email instead.");
  if (data?.status !== "ok")
    throw new Error(data?.status === "unconfirmed" ? "Verify your email in the SASE app first." : "Wrong username or password.");
  const { error: sessionError } = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
  fail(sessionError);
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
