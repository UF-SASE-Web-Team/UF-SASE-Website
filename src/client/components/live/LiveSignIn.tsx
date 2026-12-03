import type { HostPairing } from "@client/api/liveQuiz";
import { Button } from "@ui/button";
import { QRCodeSVG } from "qrcode.react";

interface LiveSignInProps {
  pairing: HostPairing | null;
  error: string | null;
  onNewCode: () => void;
}

/** Signed out: an officer approves this code in the SASE app to sign the page in. */
export function LiveSignIn({ error, onNewCode, pairing }: LiveSignInProps) {
  const appLink = pairing ? `ufsasemobile://admin/host?code=${pairing.code}` : "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#141B4B] p-6">
      <div className="flex w-full max-w-lg flex-col items-center gap-6 rounded-2xl bg-white p-8 text-center text-black">
        <h1 className="font-oswald text-3xl font-bold">Host a live quiz</h1>
        <p className="font-redhat text-muted-foreground">
          Sign in from the SASE app: scan this code with your phone&apos;s camera, or open <strong>Officer Tools → Host Quiz on Website</strong> and
          enter the number. Only officers can host.
        </p>
        {pairing ? (
          <>
            <QRCodeSVG value={appLink} size={200} level="M" aria-label="QR code to sign in from the SASE app" />
            <p className="font-oswald text-6xl font-bold tracking-[0.2em]" aria-label={`Code ${pairing.code.split("").join(" ")}`}>
              {pairing.code}
            </p>
            <p className="font-redhat text-sm text-muted-foreground" aria-live="polite">
              Waiting for approval in the app… The code changes every 5 minutes.
            </p>
          </>
        ) : (
          !error && <p className="font-redhat">Getting a code…</p>
        )}
        {error && (
          <p role="alert" className="font-redhat text-sm text-red-600">
            {error}
          </p>
        )}
        <Button variant="outline" onClick={onNewCode}>
          New code
        </Button>
      </div>
    </div>
  );
}
