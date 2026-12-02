import { emptyQuestion, trueFalseQuestion } from "@hooks/useLiveQuizEditor";
import type { QuizDraft, QuizQuestionDraft } from "@schema/liveQuizSchema";
import { cn } from "@shared/utils";
import { Button } from "@ui/button";
import { Input } from "@ui/input";
import { Textarea } from "@ui/textarea";
import { ANSWER_LOOKS } from "./answerLooks";

const TIME_LIMITS = [5, 10, 20, 30, 60, 90, 120];
const POINTS = [
  { value: 1, label: "Standard points" },
  { value: 2, label: "Double points" },
  { value: 0, label: "No points (warm-up)" },
] as const;

interface QuizEditorProps {
  draft: QuizDraft;
  /** Library quizzes have a description; GBM quizzes don't. */
  showDescription?: boolean;
  errors: Record<string, string>;
  disabled: boolean;
  onChange: (update: (current: QuizDraft) => QuizDraft) => void;
}

/** Write the quiz: a title and up to 30 questions with 2-4 answers each. */
export function QuizEditor({ disabled, draft, errors, onChange, showDescription = false }: QuizEditorProps) {
  const updateQuestion = (index: number, update: (question: QuizQuestionDraft) => QuizQuestionDraft) =>
    onChange((current) => ({ ...current, questions: current.questions.map((q, i) => (i === index ? update(q) : q)) }));

  const move = (index: number, direction: -1 | 1) =>
    onChange((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.questions.length) return current;
      const questions = [...current.questions];
      [questions[index], questions[target]] = [questions[target], questions[index]];
      return { ...current, questions };
    });

  const removeOption = (question: QuizQuestionDraft, optionIndex: number): QuizQuestionDraft => {
    const options = question.options.filter((_, i) => i !== optionIndex);
    let correct = question.correct_option;
    if (optionIndex === correct) correct = 0;
    else if (optionIndex < correct) correct -= 1;
    return { ...question, options, correct_option: correct };
  };

  return (
    <div className="flex flex-col gap-6">
      <label className="flex flex-col gap-1 font-redhat font-semibold">
        Quiz title
        <Input
          value={draft.title}
          maxLength={80}
          disabled={disabled}
          aria-invalid={Boolean(errors.title)}
          onChange={(event) => onChange((current) => ({ ...current, title: event.target.value }))}
        />
        {errors.title && <span className="text-sm font-normal text-red-600">{errors.title}</span>}
      </label>

      {showDescription && (
        <label className="flex flex-col gap-1 font-redhat font-semibold">
          Description <span className="font-normal text-muted-foreground">(optional, for officers picking a quiz)</span>
          <Textarea
            value={draft.description ?? ""}
            maxLength={300}
            disabled={disabled}
            onChange={(event) => onChange((current) => ({ ...current, description: event.target.value }))}
          />
          {errors.description && <span className="text-sm font-normal text-red-600">{errors.description}</span>}
        </label>
      )}

      {draft.questions.map((question, index) => {
        const number = index + 1;
        const error = errors[`q${index}`];
        return (
          <fieldset
            key={index}
            className={cn("flex flex-col gap-3 rounded-2xl border p-5", error ? "border-red-500" : "border-saseGray")}
            aria-invalid={Boolean(error)}
          >
            <div className="flex items-center gap-2">
              <legend className="flex-1 font-oswald text-xl font-bold">Question {number}</legend>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled || index === 0}
                onClick={() => move(index, -1)}
                aria-label={`Move question ${number} up`}
              >
                ↑
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled || index === draft.questions.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`Move question ${number} down`}
              >
                ↓
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled || draft.questions.length <= 1}
                onClick={() => onChange((current) => ({ ...current, questions: current.questions.filter((_, i) => i !== index) }))}
                aria-label={`Delete question ${number}`}
              >
                Delete
              </Button>
            </div>

            <Textarea
              aria-label={`Question ${number}`}
              placeholder="Ask a question"
              value={question.prompt}
              maxLength={200}
              disabled={disabled}
              onChange={(event) => updateQuestion(index, (q) => ({ ...q, prompt: event.target.value }))}
            />

            <div className="flex flex-col gap-2" role="radiogroup" aria-label={`Correct answer for question ${number}`}>
              {question.options.map((option, optionIndex) => {
                const look = ANSWER_LOOKS[optionIndex];
                return (
                  <div key={look.letter} className="flex items-center gap-3">
                    <input
                      type="radio"
                      name={`correct-${index}`}
                      className="size-5 accent-saseBlue"
                      checked={question.correct_option === optionIndex}
                      disabled={disabled}
                      onChange={() => updateQuestion(index, (q) => ({ ...q, correct_option: optionIndex }))}
                      aria-label={`Answer ${look.letter} is correct`}
                    />
                    <span aria-hidden className={cn("flex size-8 items-center justify-center rounded-md text-sm text-black", look.className)}>
                      {look.shape}
                    </span>
                    <Input
                      aria-label={`Question ${number}, answer ${look.letter}`}
                      placeholder={`Answer ${look.letter}`}
                      value={option}
                      maxLength={75}
                      disabled={disabled}
                      onChange={(event) =>
                        updateQuestion(index, (q) => ({ ...q, options: q.options.map((o, i) => (i === optionIndex ? event.target.value : o)) }))
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={disabled || question.options.length <= 2}
                      onClick={() => updateQuestion(index, (q) => removeOption(q, optionIndex))}
                      aria-label={`Remove answer ${look.letter}`}
                    >
                      ✕
                    </Button>
                  </div>
                );
              })}
              {question.options.length < 4 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="self-start"
                  disabled={disabled}
                  onClick={() => updateQuestion(index, (q) => ({ ...q, options: [...q.options, ""] }))}
                >
                  Add answer
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-3 font-redhat text-sm font-semibold">
                Time to answer
                <select
                  className="h-10 rounded-md border border-input bg-background px-3"
                  value={question.time_limit_seconds}
                  disabled={disabled}
                  onChange={(event) => updateQuestion(index, (q) => ({ ...q, time_limit_seconds: Number(event.target.value) }))}
                >
                  {[...new Set([...TIME_LIMITS, question.time_limit_seconds])].map((seconds) => (
                    <option key={seconds} value={seconds}>
                      {seconds} seconds
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-3 font-redhat text-sm font-semibold">
                Points
                <select
                  className="h-10 rounded-md border border-input bg-background px-3"
                  value={question.points_multiplier}
                  disabled={disabled}
                  onChange={(event) => updateQuestion(index, (q) => ({ ...q, points_multiplier: Number(event.target.value) as 0 | 1 | 2 }))}
                >
                  {POINTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1 font-redhat text-sm font-semibold">
              Explanation <span className="font-normal text-muted-foreground">(optional, shown after the answer is revealed)</span>
              <Textarea
                aria-label={`Question ${number} explanation`}
                placeholder="Why this is the answer, or a fun fact"
                value={question.explanation ?? ""}
                maxLength={300}
                disabled={disabled}
                onChange={(event) => updateQuestion(index, (q) => ({ ...q, explanation: event.target.value }))}
              />
            </label>

            {error && (
              <p role="alert" className="font-redhat text-sm text-red-600">
                {error}
              </p>
            )}
          </fieldset>
        );
      })}

      {errors.questions && <p className="font-redhat text-sm text-red-600">{errors.questions}</p>}
      {draft.questions.length < 30 && (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => onChange((current) => ({ ...current, questions: [...current.questions, emptyQuestion()] }))}
          >
            Add multiple choice
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => onChange((current) => ({ ...current, questions: [...current.questions, trueFalseQuestion()] }))}
          >
            Add true or false
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={disabled}
            onClick={() =>
              onChange((current) => ({ ...current, questions: [...current.questions, { ...current.questions[current.questions.length - 1] }] }))
            }
          >
            Duplicate last question
          </Button>
        </div>
      )}
    </div>
  );
}
