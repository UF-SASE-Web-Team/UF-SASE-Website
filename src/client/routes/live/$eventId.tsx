import { fetchGbm } from "@client/api/liveQuiz";
import { HostControls } from "@components/live/HostControls";
import { ProjectorLobby } from "@components/live/ProjectorLobby";
import { ProjectorQuestion } from "@components/live/ProjectorQuestion";
import { ProjectorStandings } from "@components/live/ProjectorStandings";
import { QuizEditor } from "@components/live/QuizEditor";
import { useLiveQuizEditor } from "@hooks/useLiveQuizEditor";
import { useLiveQuizHost, type HostView } from "@hooks/useLiveQuizHost";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@ui/button";

export const Route = createFileRoute("/live/$eventId")({
  component: LiveEventPage,
});

function LiveEventPage() {
  const { eventId } = Route.useParams();
  const host = useLiveQuizHost(eventId);

  if (host.loading) return <div className="p-10 text-center font-redhat">Loading…</div>;
  if (host.state) return <Projector host={host} state={host.state} />;
  return <EditQuiz eventId={eventId} onStart={host.start} starting={host.busy} hostError={host.error} />;
}

function Projector({ host, state }: { host: ReturnType<typeof useLiveQuizHost>; state: HostView }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#141B4B] text-white">
      <div className="flex flex-1 flex-col p-8 md:p-12">
        {state.status === "lobby" && <ProjectorLobby title={state.title} participantCount={state.participant_count} />}
        {(state.status === "question" || state.status === "reveal") && <ProjectorQuestion state={state} offsetMs={state.offsetMs} now={host.now} />}
        {(state.status === "leaderboard" || state.status === "ended") && (
          <ProjectorStandings final={state.status === "ended"} rows={state.leaderboard ?? []} />
        )}
      </div>
      {host.error && (
        <p role="alert" className="bg-[#EE5637] px-6 py-2 font-redhat text-black">
          {host.error}
        </p>
      )}
      <HostControls
        state={state}
        busy={host.busy}
        autoReveal={host.autoReveal}
        onAutoRevealChange={host.setAutoReveal}
        onNext={host.next}
        onEnd={host.end}
        onDone={host.dismiss}
      />
    </div>
  );
}

interface EditQuizProps {
  eventId: string;
  onStart: () => void;
  starting: boolean;
  hostError: string | null;
}

function EditQuiz({ eventId, hostError, onStart, starting }: EditQuizProps) {
  const gbm = useQuery({ queryKey: ["live-gbm", eventId], queryFn: () => fetchGbm(eventId) });
  const editor = useLiveQuizEditor(eventId);

  if (gbm.isSuccess && !gbm.data) {
    return (
      <div className="flex flex-col items-center gap-4 p-10 font-redhat">
        <p>That GBM wasn&apos;t found.</p>
        <Link to="/live" className="underline">
          Back to GBMs
        </Link>
      </div>
    );
  }

  const error = editor.error ?? hostError;
  const canStart = editor.hasSavedQuiz && !editor.dirty;

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 p-6 md:p-12">
      <Link to="/live" className="font-redhat text-sm text-muted-foreground underline">
        ← All GBMs
      </Link>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-1 flex-col">
          <h1 className="font-oswald text-4xl font-bold">{gbm.data?.title ?? "GBM"}</h1>
          <p className="font-redhat text-muted-foreground">Faster correct answers score more. SASE points aren&apos;t affected.</p>
        </div>
        <Button variant="outline" disabled={!editor.draft || editor.saving} onClick={editor.save}>
          {editor.saving ? "Saving…" : editor.dirty ? "Save quiz" : "Saved"}
        </Button>
        <Button
          className="bg-saseBlue text-white hover:bg-saseBlue/90"
          disabled={!canStart || starting}
          onClick={onStart}
          title={canStart ? undefined : "Save the quiz first"}
        >
          {starting ? "Opening…" : "Open lobby"}
        </Button>
      </div>
      {!canStart && editor.draft && <p className="font-redhat text-sm text-muted-foreground">Save your changes to open the lobby.</p>}
      {error && (
        <p role="alert" className="font-redhat text-red-600">
          {error}
        </p>
      )}
      {editor.loading || !editor.draft ? (
        <p className="font-redhat">Loading quiz…</p>
      ) : (
        <QuizEditor draft={editor.draft} errors={editor.errors} disabled={editor.saving} onChange={editor.change} />
      )}
      {editor.hasSavedQuiz && (
        <Button
          variant="destructive"
          className="self-start"
          onClick={() => {
            if (window.confirm("Delete this quiz? This removes every question.")) editor.remove();
          }}
        >
          Delete quiz
        </Button>
      )}
    </div>
  );
}
