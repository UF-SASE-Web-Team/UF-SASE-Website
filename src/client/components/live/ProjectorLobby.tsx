import { imageUrls } from "@/client/assets/imageUrls";
import { AnswerShapesBackdrop } from "@components/live/AnswerShapesBackdrop";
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

        <h1 className="mt-[4vh] font-oswald text-[clamp(2.25rem,8vh,4.5rem)] font-bold leading-tight">{title}</h1>

        {joinCode ? (
          // Sized from the viewport height so the row never grows into the title on a short screen.
          <div className="mt-[4vh] flex flex-1 flex-col items-center gap-10 md:flex-row md:gap-16">
            <div className="size-[clamp(11rem,42vh,22rem)] shrink-0 rounded-3xl bg-white p-[clamp(0.75rem,2.5vh,1.5rem)]">
              <QRCodeSVG
                value={`ufsasemobile://quiz/join?code=${joinCode}`}
                size={320}
                level="M"
                fgColor="#141B4B"
                className="size-full"
                aria-label="QR code to join in the SASE app"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              <p className="font-redhat text-[clamp(1.125rem,3.2vh,1.875rem)] text-white/75">
                Scan with your phone, or open the SASE app,
                <br />
                tap <span className="font-bold text-white">Join a live quiz</span> and enter
              </p>
              <p
                className="font-oswald text-[clamp(4rem,min(12vw,24vh),11rem)] font-bold leading-none tracking-[0.1em]"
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
