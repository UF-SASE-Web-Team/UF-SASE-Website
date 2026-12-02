interface ProjectorLobbyProps {
  title: string;
  participantCount: number;
}

/** Before the first question: how to join, and who's in. */
export function ProjectorLobby({ participantCount, title }: ProjectorLobbyProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
      <h1 className="font-oswald text-6xl font-bold md:text-8xl">{title}</h1>
      <ol className="flex flex-col gap-3 font-redhat text-2xl md:text-3xl">
        <li>1. Open the SASE app</li>
        <li>2. Check in to this GBM</li>
        <li>
          3. Tap <span className="font-bold text-[#FFC42F]">Join live quiz</span> on the Home tab
        </li>
      </ol>
      <p className="font-oswald text-5xl font-bold" aria-live="polite">
        {participantCount} {participantCount === 1 ? "player" : "players"}
      </p>
    </div>
  );
}
