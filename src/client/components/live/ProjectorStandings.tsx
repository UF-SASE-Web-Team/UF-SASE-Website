import type { QuizLeaderRow } from "@schema/liveQuizSchema";
import { cn } from "@shared/utils";

interface ProjectorStandingsProps {
  final: boolean;
  rows: Array<QuizLeaderRow>;
}

const PODIUM = [
  { place: 1, height: "h-64", className: "bg-[#FFC42F]" },
  { place: 2, height: "h-48", className: "bg-[#CBCBD4]" },
  { place: 3, height: "h-36", className: "bg-[#F7B0A1]" },
];

/** Between questions: the top 10. At the end: a podium for the top 3. */
export function ProjectorStandings({ final, rows }: ProjectorStandingsProps) {
  const podium = final ? rows.slice(0, 3) : [];
  const rest = final ? rows.slice(3) : rows;
  // 2nd, 1st, 3rd from left to right.
  const podiumOrder = [1, 0, 2].map((i) => podium[i]).filter(Boolean);

  return (
    <div className="flex flex-1 flex-col items-center gap-10">
      <h1 className="font-oswald text-6xl font-bold">{final ? "Final results" : "Leaderboard"}</h1>

      {rows.length === 0 && <p className="font-redhat text-2xl text-white/70">No points yet.</p>}

      {podiumOrder.length > 0 && (
        <ol className="flex items-end justify-center gap-6" aria-label="Podium">
          {podiumOrder.map((row) => {
            const look = PODIUM[Math.min(row.member_rank, 3) - 1];
            return (
              <li key={row.user_id} className="flex w-56 flex-col items-center gap-3 text-center">
                <span className="font-redhat text-2xl font-bold">{row.full_name}</span>
                <span className="font-oswald text-xl text-white/70">{row.points.toLocaleString()}</span>
                <span
                  className={cn(
                    "flex w-full items-start justify-center rounded-t-2xl pt-4 font-oswald text-6xl font-bold text-black",
                    look.height,
                    look.className,
                  )}
                >
                  {row.member_rank}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {rest.length > 0 && (
        <ol className="flex w-full max-w-3xl flex-col gap-3">
          {rest.map((row) => (
            <li key={row.user_id} className="flex items-center gap-6 rounded-xl bg-white/10 px-6 py-4 font-redhat text-2xl">
              <span className="w-10 font-oswald font-bold">{row.member_rank}</span>
              <span className="flex-1 font-semibold">{row.full_name}</span>
              <span className="font-oswald">{row.points.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
