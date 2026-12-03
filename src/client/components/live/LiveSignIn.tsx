import { imageUrls } from "@/client/assets/imageUrls";
import { AnswerShapesBackdrop } from "@components/live/AnswerShapesBackdrop";
import { useState, type FormEvent } from "react";

interface LiveSignInProps {
  error: string | null;
  busy: boolean;
  onSignIn: (identifier: string, password: string) => void;
}

const FIELD =
  "h-14 w-full rounded-xl bg-white px-4 font-redhat text-lg text-[#141B4B] placeholder:text-[#141B4B]/50 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white/60";

/** Signed out: an officer signs in with their SASE app account to build and host quizzes. */
export function LiveSignIn({ busy, error, onSignIn }: LiveSignInProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const ready = identifier.trim() !== "" && password !== "";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (ready && !busy) onSignIn(identifier, password);
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#141B4B] p-8 text-white md:p-12">
      <AnswerShapesBackdrop />
      <img src={imageUrls["WhiteSASELogo.png"]} alt="SASE" className="relative h-12 w-auto self-start" />
      <div className="relative flex flex-1 items-center justify-center">
        <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h1 className="font-oswald text-5xl font-bold">Host a live quiz</h1>
            <p className="font-redhat text-lg text-white/75">Sign in with your SASE app account. Only officers can host.</p>
          </div>
          <label className="flex flex-col gap-2 font-redhat font-bold">
            Username or email
            <input
              className={FIELD}
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              disabled={busy}
            />
          </label>
          <label className="flex flex-col gap-2 font-redhat font-bold">
            Password
            <input
              className={FIELD}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              disabled={busy}
            />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-white/10 px-4 py-3 font-redhat">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={!ready || busy}
            className="h-14 rounded-xl bg-white font-redhat text-lg font-bold text-[#141B4B] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
