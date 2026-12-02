import {
  applyLibraryQuizToGbm,
  deleteEventQuiz,
  deleteLibraryQuiz,
  fetchEventQuiz,
  fetchLibraryQuiz,
  saveEventQuiz,
  saveLibraryQuiz,
} from "@client/api/liveQuiz";
import { quizDraftSchema, type QuizDraft, type QuizQuestionDraft } from "@schema/liveQuizSchema";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

export const emptyQuestion = (): QuizQuestionDraft => ({
  prompt: "",
  options: ["", ""],
  correct_option: 0,
  time_limit_seconds: 20,
  explanation: null,
  points_multiplier: 1,
});

export const trueFalseQuestion = (): QuizQuestionDraft => ({ ...emptyQuestion(), options: ["True", "False"], time_limit_seconds: 10 });

const emptyDraft = (title: string): QuizDraft => ({ title, description: null, questions: [emptyQuestion()] });

/** Problems keyed "title", "description", "questions" or "q<index>" (first message per question). */
export function quizDraftErrors(draft: QuizDraft): Record<string, string> {
  const result = quizDraftSchema.safeParse(draft);
  if (result.success) return {};
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const [first, index] = issue.path;
    const key = first === "questions" && typeof index === "number" ? `q${index}` : String(first ?? "questions");
    errors[key] ??= issue.message;
  }
  return errors;
}

interface DraftSource {
  queryKey: ReadonlyArray<unknown>;
  load: () => Promise<QuizDraft | null>;
  save: (draft: QuizDraft) => Promise<unknown>;
  remove: () => Promise<void>;
  defaultTitle: string;
  enabled?: boolean;
}

/** Load, edit, validate and save one quiz draft. */
function useQuizDraft({ defaultTitle, enabled = true, load, queryKey, remove: removeQuiz, save: saveQuiz }: DraftSource) {
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey, queryFn: load, enabled });
  const [draft, setDraft] = useState<QuizDraft | null>(enabled ? null : emptyDraft(defaultTitle));
  const [dirty, setDirty] = useState(!enabled);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (saved.isSuccess && !dirty) setDraft(saved.data ?? emptyDraft(defaultTitle));
  }, [defaultTitle, dirty, saved.data, saved.isSuccess]);

  const change = (update: (current: QuizDraft) => QuizDraft) => {
    setDraft((current) => (current ? update(current) : current));
    setDirty(true);
  };

  const save = useMutation({
    mutationFn: (next: QuizDraft) => saveQuiz(next),
    onSuccess: () => {
      setDirty(false);
      void queryClient.invalidateQueries({ queryKey });
    },
  });
  const remove = useMutation({
    mutationFn: removeQuiz,
    onSuccess: () => {
      setDirty(false);
      setDraft(emptyDraft(defaultTitle));
      queryClient.setQueryData(queryKey, null);
    },
  });

  /** Validates, then saves. Resolves with the save result, or undefined when invalid. */
  const submit = async () => {
    if (!draft) return undefined;
    const problems = quizDraftErrors(draft);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return undefined;
    return save.mutateAsync(draft).catch(() => undefined);
  };

  const failure = saved.error ?? save.error ?? remove.error;
  return {
    draft,
    hasSavedQuiz: Boolean(saved.data),
    dirty,
    errors,
    loading: enabled && saved.isLoading,
    saving: save.isPending || remove.isPending,
    error: failure instanceof Error ? failure.message : null,
    change,
    save: submit,
    remove: () => remove.mutateAsync().catch(() => undefined),
    reload: () => {
      setDirty(false);
      return queryClient.invalidateQueries({ queryKey });
    },
  };
}

/** The quiz attached to one GBM. */
export function useLiveQuizEditor(eventId: string) {
  const queryClient = useQueryClient();
  const editor = useQuizDraft({
    queryKey: ["live-quiz-draft", eventId],
    load: () => fetchEventQuiz(eventId),
    save: (draft) => saveEventQuiz(eventId, draft),
    remove: () => deleteEventQuiz(eventId),
    defaultTitle: "GBM Trivia",
  });

  const loadFromLibrary = useMutation({
    mutationFn: (quizId: string) => applyLibraryQuizToGbm(quizId, eventId),
    onSuccess: () => editor.reload(),
  });
  const copyToLibrary = useMutation({
    mutationFn: (draft: QuizDraft) => saveLibraryQuiz(null, draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["live-quiz-library"] }),
  });

  const failure = loadFromLibrary.error ?? copyToLibrary.error;
  return {
    ...editor,
    error: editor.error ?? (failure instanceof Error ? failure.message : null),
    saving: editor.saving || loadFromLibrary.isPending || copyToLibrary.isPending,
    loadFromLibrary: (quizId: string) => loadFromLibrary.mutate(quizId),
    copyToLibrary: () => editor.draft && copyToLibrary.mutateAsync(editor.draft).catch(() => undefined),
  };
}

/** A reusable quiz in the library. `quizId` null means a new one. */
export function useLibraryQuizEditor(quizId: string | null) {
  const queryClient = useQueryClient();
  return useQuizDraft({
    queryKey: ["live-quiz-library", quizId],
    load: () => (quizId ? fetchLibraryQuiz(quizId) : Promise.resolve(null)),
    save: async (draft) => {
      const id = await saveLibraryQuiz(quizId, draft);
      await queryClient.invalidateQueries({ queryKey: ["live-quiz-library"] });
      return id;
    },
    remove: async () => {
      if (quizId) await deleteLibraryQuiz(quizId);
      await queryClient.invalidateQueries({ queryKey: ["live-quiz-library"] });
    },
    defaultTitle: "New quiz",
    enabled: Boolean(quizId),
  });
}
