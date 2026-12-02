import { fetchGbms, signOutOfLiveQuiz } from "@client/api/liveQuiz";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@ui/button";

export const Route = createFileRoute("/live/")({
  component: PickGbm,
});

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Choose the GBM whose quiz to write or host. */
function PickGbm() {
  const gbms = useQuery({ queryKey: ["live-quiz-gbms"], queryFn: fetchGbms });
  const now = Date.now();

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 p-6 md:p-12">
      <div className="flex items-center gap-4">
        <h1 className="flex-1 font-oswald text-4xl font-bold">Live quiz</h1>
        <Button variant="outline" onClick={() => void signOutOfLiveQuiz()}>
          Sign out
        </Button>
      </div>
      <p className="font-redhat text-muted-foreground">
        Pick a GBM to write its quiz or host it on the projector. Members who are checked in play from the SASE app.
      </p>

      {gbms.isLoading && <p className="font-redhat">Loading GBMs…</p>}
      {gbms.error && (
        <p role="alert" className="font-redhat text-red-600">
          {gbms.error.message}
        </p>
      )}
      {gbms.data?.length === 0 && <p className="font-redhat">No GBMs today or coming up. Add one in the SASE app&apos;s Officer Tools.</p>}

      <ul className="flex flex-col gap-3">
        {gbms.data?.map((gbm) => {
          const live = Date.parse(gbm.starts_at) - 30 * 60 * 1000 <= now && now <= Date.parse(gbm.ends_at) + 30 * 60 * 1000;
          return (
            <li key={gbm.id}>
              <Link
                to="/live/$eventId"
                params={{ eventId: gbm.id }}
                className="flex items-center gap-4 rounded-2xl border border-saseGray p-5 transition-colors hover:bg-muted"
              >
                <span className="flex flex-1 flex-col">
                  <span className="font-redhat text-lg font-bold">{gbm.title}</span>
                  <span className="font-redhat text-sm text-muted-foreground">{when(gbm.starts_at)}</span>
                </span>
                {live && <span className="rounded-full bg-saseGreen px-3 py-1 font-redhat text-sm font-bold text-black">Happening now</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
