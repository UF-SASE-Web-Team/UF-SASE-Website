import { claimHostPairing, createHostPairing, fetchIsOfficer, signOutOfLiveQuiz, type HostPairing } from "@client/api/liveQuiz";
import { getSupabase, isLiveQuizConfigured } from "@client/utils/supabase";
import { useCallback, useEffect, useState } from "react";

export type LiveQuizAuthStatus = "loading" | "unconfigured" | "signed-out" | "officer";

const CLAIM_POLL_MS = 2000;

/**
 * Officer sign-in for /live, done from the SASE app: the page shows a code,
 * an officer approves it in the app, and this browser is signed in as them.
 */
export function useLiveQuizAuth() {
  const [status, setStatus] = useState<LiveQuizAuthStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [pairing, setPairing] = useState<HostPairing | null>(null);
  // Bumped to ask for a fresh code (after one expires or on retry).
  const [attempt, setAttempt] = useState(0);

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

  // While signed out: get a code, then wait for an officer to approve it.
  useEffect(() => {
    if (status !== "signed-out") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async (current: HostPairing) => {
      try {
        const result = await claimHostPairing(current);
        if (!active) return;
        if (result === "approved") {
          setPairing(null);
          await confirmOfficer();
        } else if (result === "expired") {
          setAttempt((n) => n + 1);
        } else {
          timer = setTimeout(() => void poll(current), CLAIM_POLL_MS);
        }
      } catch (cause) {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Couldn't check the code.");
        timer = setTimeout(() => void poll(current), CLAIM_POLL_MS * 2);
      }
    };

    createHostPairing()
      .then((next) => {
        if (!active) return;
        setPairing(next);
        timer = setTimeout(() => void poll(next), CLAIM_POLL_MS);
      })
      .catch((cause) => active && setError(cause instanceof Error ? cause.message : "Couldn't get a sign-in code."));

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [attempt, confirmOfficer, status]);

  const signOut = async () => {
    await signOutOfLiveQuiz();
    setStatus("signed-out");
  };

  return { status, error, pairing, newCode: () => setAttempt((n) => n + 1), signOut };
}
