import { imageUrls } from "@/client/assets/imageUrls";
import { QRCodeSVG } from "qrcode.react";

interface ProjectorLobbyProps {
  title: string;
  participantCount: number;
  /** Games hosted from the library are joined with this code; GBM games by checking in. */
  joinCode: string | null;
}

/** Faint outlines of the four answer shapes, the same backdrop as the app's quiz screens. */
function AnswerShapesBackdrop() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 size-full"
      fill="none"
      stroke="white"
      strokeOpacity="0.08"
      strokeWidth="14"
      strokeLinejoin="round"
    >
      <path d="M1290 70l190 330h-380z" />
      <rect x="1180" y="560" width="300" height="300" rx="24" transform="rotate(12 1330 710)" />
      <circle cx="840" cy="800" r="150" />
      <path d="M700 40l130 130-130 130-130-130z" />
      <path d="M190 660l130 226H60z" />
      <rect x="40" y="-70" width="220" height="220" rx="20" transform="rotate(-14 150 40)" />
    </svg>
  );
}

/** Before the first question: how to join, and who's in. */
export function ProjectorLobby({ joinCode, participantCount, title }: ProjectorLobbyProps) {
  return (
    // Negative margins undo the projector's padding so the backdrop reaches the edges.
    <div className="relative -m-8 flex flex-1 flex-col overflow-hidden p-8 md:-m-12 md:p-12">
      <AnswerShapesBackdrop />
      <div className="relative flex flex-1 flex-col">
        <div className="flex items-center justify-between">
          <img src={imageUrls["WhiteSASELogo.png"]} alt="SASE" className="h-12 w-auto" />
          <p className="font-redhat text-2xl font-bold md:text-3xl" aria-live="polite">
            {participantCount} {participantCount === 1 ? "player" : "players"}
          </p>
        </div>

        <h1 className="mt-10 font-oswald text-6xl font-bold leading-tight md:text-7xl">{title}</h1>

        {joinCode ? (
          <div className="flex flex-1 flex-col items-center gap-10 md:flex-row md:gap-20">
            <div className="rounded-3xl bg-white p-6">
              <QRCodeSVG
                value={`ufsasemobile://quiz/join?code=${joinCode}`}
                size={320}
                level="M"
                fgColor="#141B4B"
                aria-label="QR code to join in the SASE app"
              />
            </div>
            <div className="flex flex-col gap-4">
              <p className="font-redhat text-2xl text-white/75 md:text-3xl">
                Scan with your phone, or open the SASE app,
                <br />
                tap <span className="font-bold text-white">Join a live quiz</span> and enter
              </p>
              <p
                className="font-oswald text-9xl font-bold leading-none tracking-[0.1em] md:text-[11rem]"
                aria-label={`Game code ${joinCode.split("").join(" ")}`}
              >
                {joinCode}
              </p>
            </div>
          </div>
        ) : (
          <ol className="flex flex-1 flex-col justify-center gap-6 font-redhat text-3xl md:text-5xl">
            <li>1. Open the SASE app</li>
            <li>2. Check in to this GBM</li>
            <li>
              3. Tap <span className="font-bold">Join live quiz</span> on the Home tab
            </li>
          </ol>
        )}
      </div>
    </div>
  );
}
