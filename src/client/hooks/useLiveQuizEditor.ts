import { deleteEventQuiz, fetchEventQuiz, saveEventQuiz } from "@client/api/liveQuiz";
import { quizDraftSchema, type QuizDraft, type QuizQuestionDraft } from "@schema/liveQuizSchema";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

export const emptyQuestion = (): QuizQuestionDraft => ({ prompt: "", options: ["", ""], correct_option: 0, time_limit_seconds: 20 });
const emptyDraft = (): QuizDraft => ({ title: "GBM Trivia", questions: [emptyQuestion()] });

/** Problems keyed "title", "questions" or "q<index>" (first message per question). */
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

/** Load, edit and save the quiz for one GBM. */
export function useLiveQuizEditor(eventId: string) {
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: ["live-quiz-draft", eventId], queryFn: () => fetchEventQuiz(eventId) });
  const [draft, setDraft] = useState<QuizDraft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (saved.isSuccess && !dirty) setDraft(saved.data ?? emptyDraft());
  }, [dirty, saved.data, saved.isSuccess]);

  const change = (update: (current: QuizDraft) => QuizDraft) => {
    setDraft((current) => (current ? update(current) : current));
    setDirty(true);
  };

  const save = useMutation({
    mutationFn: (next: QuizDraft) => saveEventQuiz(eventId, next),
    onSuccess: () => {
      setDirty(false);
      void queryClient.invalidateQueries({ queryKey: ["live-quiz-draft", eventId] });
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteEventQuiz(eventId),
    onSuccess: () => {
      setDirty(false);
      setDraft(emptyDraft());
      queryClient.setQueryData(["live-quiz-draft", eventId], null);
    },
  });

  const submit = () => {
    if (!draft) return;
    const problems = quizDraftErrors(draft);
    setErrors(problems);
    if (Object.keys(problems).length === 0) save.mutate(draft);
  };

  const failure = saved.error ?? save.error ?? remove.error;
  return {
    draft,
    hasSavedQuiz: Boolean(saved.data),
    dirty,
    errors,
    loading: saved.isLoading,
    saving: save.isPending,
    error: failure instanceof Error ? failure.message : null,
    change,
    save: submit,
    remove: () => remove.mutate(),
  };
}
