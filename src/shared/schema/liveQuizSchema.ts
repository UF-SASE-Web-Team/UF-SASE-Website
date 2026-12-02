import { z } from "zod";

// Shapes returned by the SASE app's live quiz RPCs (Supabase).

export const quizStatusSchema = z.enum(["lobby", "question", "reveal", "leaderboard", "ended"]);
export type QuizStatus = z.infer<typeof quizStatusSchema>;

export const quizLeaderRowSchema = z.object({
  member_rank: z.number(),
  user_id: z.string(),
  full_name: z.string(),
  username: z.string().nullable(),
  points: z.number(),
  correct_count: z.number(),
});
export type QuizLeaderRow = z.infer<typeof quizLeaderRowSchema>;

export const quizHostStateSchema = z.object({
  session_id: z.string(),
  event_id: z.string(),
  title: z.string(),
  status: quizStatusSchema,
  question_count: z.number(),
  participant_count: z.number(),
  position: z.number().nullable(),
  question: z
    .object({
      prompt: z.string(),
      options: z.array(z.string()),
      time_limit_seconds: z.number(),
      points_multiplier: z.number().optional(),
    })
    .nullable(),
  question_started_at: z.string().nullable(),
  question_ends_at: z.string().nullable(),
  correct_option: z.number().nullable(),
  explanation: z.string().nullable().optional(),
  option_counts: z.array(z.number()).nullable(),
  // Only from get_quiz_host_state.
  server_now: z.string().optional(),
  poll_ms: z.number().optional(),
  answered_count: z.number().optional(),
  leaderboard: z.array(quizLeaderRowSchema).optional(),
});
export type QuizHostState = z.infer<typeof quizHostStateSchema>;

export const quizQuestionDraftSchema = z
  .object({
    prompt: z.string().trim().min(1, "Write the question.").max(200, "Keep the question under 200 characters."),
    options: z
      .array(z.string().trim().min(1, "Fill in every answer.").max(75, "Keep answers under 75 characters."))
      .min(2, "Give 2 to 4 answers.")
      .max(4, "Give 2 to 4 answers."),
    correct_option: z.number().int().min(0),
    time_limit_seconds: z.number().int().min(5, "Allow at least 5 seconds.").max(120, "Allow at most 120 seconds."),
    // Shown on the projector and phones after the reveal.
    explanation: z.string().trim().max(300, "Keep the explanation under 300 characters.").nullish(),
    // 0 = no points, 1 = standard, 2 = double points.
    points_multiplier: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(1),
  })
  .refine((question) => question.correct_option < question.options.length, {
    message: "Mark the correct answer.",
    path: ["correct_option"],
  });
export type QuizQuestionDraft = z.infer<typeof quizQuestionDraftSchema>;

export const quizDraftSchema = z.object({
  title: z.string().trim().min(1, "Give the quiz a title.").max(80, "Keep the title under 80 characters."),
  description: z.string().trim().max(300, "Keep the description under 300 characters.").nullish(),
  questions: z.array(quizQuestionDraftSchema).min(1, "Add at least one question.").max(30, "A quiz can have up to 30 questions."),
});
export type QuizDraft = z.infer<typeof quizDraftSchema>;

export const gbmEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
});
export type GbmEvent = z.infer<typeof gbmEventSchema>;

export const libraryQuizSummarySchema = z.object({
  quiz_id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  question_count: z.number(),
  updated_at: z.string(),
  created_by_name: z.string().nullable(),
});
export type LibraryQuizSummary = z.infer<typeof libraryQuizSummarySchema>;
