import { HostControls } from "@components/live/HostControls";
import { ProjectorLobby } from "@components/live/ProjectorLobby";
import { ProjectorQuestion } from "@components/live/ProjectorQuestion";
import { ProjectorStandings } from "@components/live/ProjectorStandings";
import type { HostView, useLiveQuizHost } from "@hooks/useLiveQuizHost";

/** The full-screen projector view and host controls for a game in progress. */
export function Projector({ host, state }: { host: ReturnType<typeof useLiveQuizHost>; state: HostView }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#141B4B] text-white">
      <div className="flex flex-1 flex-col p-8 md:p-12">
        {state.status === "lobby" && (
          <ProjectorLobby title={state.title} participantCount={state.participant_count} joinCode={state.join_code ?? null} />
        )}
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
