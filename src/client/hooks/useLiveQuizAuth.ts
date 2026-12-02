import { fetchIsOfficer, signInToLiveQuiz, signOutOfLiveQuiz } from "@client/api/liveQuiz";
import { getSupabase, isLiveQuizConfigured } from "@client/utils/supabase";
import { useCallback, useEffect, useState } from "react";

export type LiveQuizAuthStatus = "loading" | "unconfigured" | "signed-out" | "officer";

/** Officer sign-in for /live, with the SASE app account (not the website account). */
export function useLiveQuizAuth() {
  const [status, setStatus] = useState<LiveQuizAuthStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const confirmOfficer = useCallback(async () => {
    if (await fetchIsOfficer()) {
      setStatus("officer");
      return;
    }
    await signOutOfLiveQuiz();
    setStatus("signed-out");
    setError("Only SASE officers can host a live quiz.");
  }, []);

  useEffect(() => {
    if (!isLiveQuizConfigured()) {
      setStatus("unconfigured");
      return;
    }
    let active = true;
    const supabase = getSupabase();
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        if (!data.session) setStatus("signed-out");
        else await confirmOfficer();
      })
      .catch(() => active && setStatus("signed-out"));
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) setStatus("signed-out");
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [confirmOfficer]);

  const signIn = async (identifier: string, password: string) => {
    setBusy(true);
    setError(null);
    try {
      await signInToLiveQuiz(identifier, password);
      await confirmOfficer();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn't sign in.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    await signOutOfLiveQuiz();
    setStatus("signed-out");
  };

  return { status, error, busy, signIn, signOut };
}
