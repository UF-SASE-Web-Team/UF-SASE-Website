import { saveLibraryQuiz } from "@client/api/liveQuiz";
import { QuizEditor } from "@components/live/QuizEditor";
import { useLibraryQuizEditor } from "@hooks/useLiveQuizEditor";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { useState } from "react";

export const Route = createFileRoute("/live/quizzes/$quizId")({
  component: LibraryQuizPage,
});

/** Create or edit a reusable quiz. `new` creates one. */
function LibraryQuizPage() {
  const { quizId } = Route.useParams();
  const isNew = quizId === "new";
  const navigate = useNavigate();
  const editor = useLibraryQuizEditor(isNew ? null : quizId);
  const queryClient = useQueryClient();
  const [duplicating, setDuplicating] = useState(false);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);

  const save = async () => {
    const savedId = await editor.save();
    if (isNew && typeof savedId === "string") {
      await navigate({ to: "/live/quizzes/$quizId", params: { quizId: savedId }, replace: true });
    }
  };

  /** Saves a copy as a new library quiz and opens it. */
  const duplicate = async () => {
    if (!editor.draft) return;
    setDuplicating(true);
    setDuplicateError(null);
    try {
      const copyId = await saveLibraryQuiz(null, { ...editor.draft, title: `${editor.draft.title} (copy)`.slice(0, 80) });
      await queryClient.invalidateQueries({ queryKey: ["live-quiz-library"] });
      await navigate({ to: "/live/quizzes/$quizId", params: { quizId: copyId } });
    } catch (cause) {
      setDuplicateError(cause instanceof Error ? cause.message : "Couldn't duplicate the quiz.");
    } finally {
      setDuplicating(false);
    }
  };

  if (!isNew && !editor.loading && !editor.draft && !editor.error) {
    return (
      <div className="flex flex-col items-center gap-4 p-10 font-redhat">
        <p>That quiz wasn&apos;t found.</p>
        <Link to="/live" className="underline">
          Back to the library
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 p-6 md:p-12">
      <Link to="/live" className="font-redhat text-sm text-muted-foreground underline">
        ← Quiz library
      </Link>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="flex-1 font-oswald text-4xl font-bold">{isNew ? "New quiz" : "Edit quiz"}</h1>
        {!isNew && (
          <Button
            variant="outline"
            disabled={editor.saving || editor.dirty || duplicating}
            onClick={() => void duplicate()}
            title={editor.dirty ? "Save first to duplicate" : undefined}
          >
            {duplicating ? "Duplicating…" : "Duplicate"}
          </Button>
        )}
        <Button className="bg-saseBlue text-white hover:bg-saseBlue/90" disabled={!editor.draft || editor.saving} onClick={() => void save()}>
          {editor.saving ? "Saving…" : editor.dirty ? "Save quiz" : "Saved"}
        </Button>
      </div>
      <p className="font-redhat text-muted-foreground">
        To run it, open a GBM from the live quiz page and choose this quiz under &quot;Use a quiz from the library&quot;.
      </p>
      {(editor.error ?? duplicateError) && (
        <p role="alert" className="font-redhat text-red-600">
          {editor.error ?? duplicateError}
        </p>
      )}
      {editor.loading || !editor.draft ? (
        <p className="font-redhat">Loading quiz…</p>
      ) : (
        <QuizEditor draft={editor.draft} errors={editor.errors} disabled={editor.saving} onChange={editor.change} showDescription />
      )}
      {!isNew && (
        <Button
          variant="destructive"
          className="self-start"
          disabled={editor.saving}
          onClick={async () => {
            if (!window.confirm("Delete this quiz from the library? GBMs that already use it keep their copy.")) return;
            await editor.remove();
            await navigate({ to: "/live" });
          }}
        >
          Delete quiz
        </Button>
      )}
    </div>
  );
}
