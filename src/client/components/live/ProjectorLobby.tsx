import { QRCodeSVG } from "qrcode.react";

interface ProjectorLobbyProps {
  title: string;
  participantCount: number;
  /** Games hosted from the library are joined with this code; GBM games by checking in. */
  joinCode: string | null;
}

/** Before the first question: how to join, and who's in. */
export function ProjectorLobby({ joinCode, participantCount, title }: ProjectorLobbyProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
      <h1 className="font-oswald text-6xl font-bold md:text-8xl">{title}</h1>
      {joinCode ? (
        <div className="flex flex-col items-center gap-8 md:flex-row md:gap-16">
          <div className="rounded-2xl bg-white p-4">
            <QRCodeSVG value={`ufsasemobile://quiz/join?code=${joinCode}`} size={220} level="M" aria-label="QR code to join in the SASE app" />
          </div>
          <div className="flex flex-col items-center gap-4">
            <p className="font-redhat text-2xl md:text-3xl">
              Scan, or open the SASE app and tap <span className="font-bold text-[#FFC42F]">Join a live quiz</span> on Home
            </p>
            <p className="font-oswald text-8xl font-bold tracking-[0.15em]" aria-label={`Game code ${joinCode.split("").join(" ")}`}>
              {joinCode}
            </p>
          </div>
        </div>
      ) : (
        <ol className="flex flex-col gap-3 font-redhat text-2xl md:text-3xl">
          <li>1. Open the SASE app</li>
          <li>2. Check in to this GBM</li>
          <li>
            3. Tap <span className="font-bold text-[#FFC42F]">Join live quiz</span> on the Home tab
          </li>
        </ol>
      )}
      <p className="font-oswald text-5xl font-bold" aria-live="polite">
        {participantCount} {participantCount === 1 ? "player" : "players"}
      </p>
    </div>
  );
}
