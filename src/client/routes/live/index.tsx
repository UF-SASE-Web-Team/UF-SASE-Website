import { fetchGbms, listLibraryQuizzes, signOutOfLiveQuiz } from "@client/api/liveQuiz";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@ui/button";

export const Route = createFileRoute("/live/")({
  component: PickGbm,
});

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** The quiz library, and the GBMs to host a quiz at. */
function PickGbm() {
  const gbms = useQuery({ queryKey: ["live-quiz-gbms"], queryFn: fetchGbms });
  const library = useQuery({ queryKey: ["live-quiz-library"], queryFn: listLibraryQuizzes });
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
        Build quizzes in the library any time, then load one into a GBM and host it on the projector. Members who are checked in to the GBM play from
        the SASE app.
      </p>

      <section className="flex flex-col gap-3" aria-labelledby="library-heading">
        <div className="flex items-center gap-4">
          <h2 id="library-heading" className="flex-1 font-oswald text-2xl font-bold">
            Quiz library
          </h2>
          <Link
            to="/live/quizzes/$quizId"
            params={{ quizId: "new" }}
            className="rounded-xl bg-saseBlue px-4 py-2 font-redhat font-semibold text-white"
          >
            New quiz
          </Link>
        </div>
        {library.isLoading && <p className="font-redhat">Loading quizzes…</p>}
        {library.error && (
          <p role="alert" className="font-redhat text-red-600">
            {library.error.message}
          </p>
        )}
        {library.data?.length === 0 && <p className="font-redhat text-muted-foreground">No quizzes yet. Make one to reuse at any GBM.</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {library.data?.map((quiz) => (
            <li key={quiz.quiz_id}>
              <Link
                to="/live/quizzes/$quizId"
                params={{ quizId: quiz.quiz_id }}
                className="flex h-full flex-col gap-1 rounded-2xl border border-saseGray p-5 transition-colors hover:bg-muted"
              >
                <span className="font-redhat text-lg font-bold">{quiz.title}</span>
                {quiz.description && <span className="line-clamp-2 font-redhat text-sm">{quiz.description}</span>}
                <span className="font-redhat text-sm text-muted-foreground">
                  {quiz.question_count} {quiz.question_count === 1 ? "question" : "questions"} · edited {when(quiz.updated_at)}
                  {quiz.created_by_name ? ` · by ${quiz.created_by_name}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <h2 className="font-oswald text-2xl font-bold">Host at a GBM</h2>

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
