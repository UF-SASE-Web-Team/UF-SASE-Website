import { Button } from "@ui/button";
import { Input } from "@ui/input";
import { useState } from "react";

interface LiveSignInProps {
  error: string | null;
  busy: boolean;
  onSignIn: (identifier: string, password: string) => void;
}

/** Officer sign-in with the SASE app account. */
export function LiveSignIn({ busy, error, onSignIn }: LiveSignInProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#141B4B] p-6">
      <form
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-white p-8 dark:bg-neutral-900"
        onSubmit={(event) => {
          event.preventDefault();
          onSignIn(identifier, password);
        }}
      >
        <h1 className="font-oswald text-3xl font-bold">Host a live quiz</h1>
        <p className="font-redhat text-sm text-muted-foreground">Sign in with your SASE app account. Only officers can host.</p>
        <label className="flex flex-col gap-1 font-redhat text-sm font-semibold">
          Username or email
          <Input autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} required />
        </label>
        <label className="flex flex-col gap-1 font-redhat text-sm font-semibold">
          Password
          <Input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        {error && (
          <p role="alert" className="font-redhat text-sm text-red-600">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
