import { imageUrls } from "@assets/imageUrls";
import { seo } from "@client/utils/seo";
import { LiveSignIn } from "@components/live/LiveSignIn";
import { useLiveQuizAuth } from "@hooks/useLiveQuizAuth";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/live")({
  meta: () => [
    ...seo({
      title: "Live Quiz | UF SASE",
      description: "Host a live GBM quiz that members answer in the SASE app.",
      image: imageUrls["SASELogo.png"],
    }),
  ],
  component: LiveLayout,
});

/** Officer-only. Runs in the browser only: the session is kept in sessionStorage. */
function LiveLayout() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="min-h-screen bg-[#141B4B]" />;
  return <LiveGate />;
}

function LiveGate() {
  const auth = useLiveQuizAuth();

  if (auth.status === "loading") {
    return <div className="flex min-h-screen items-center justify-center bg-[#141B4B] font-redhat text-white">Loading…</div>;
  }
  if (auth.status === "unconfigured") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141B4B] p-6 text-center font-redhat text-white">
        Live quiz isn&apos;t set up on this site yet: add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
      </div>
    );
  }
  if (auth.status === "signed-out") {
    return <LiveSignIn error={auth.error} busy={auth.busy} onSignIn={(identifier, password) => void auth.signIn(identifier, password)} />;
  }
  return <Outlet />;
}
