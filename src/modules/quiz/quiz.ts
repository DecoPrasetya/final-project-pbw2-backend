import { z } from 'zod';

const OptionInputSchema = z.object({
  optionText: z
    .string({ message: 'Option text must be a string' })
    .trim()
    .min(1, 'Option text is required'),
  isCorrect: z.boolean({ message: 'isCorrect must be a boolean' }),
  order: z
    .coerce
    .number({ message: 'Order must be a number' })
    .int('Order must be an integer')
    .min(0, 'Order must be at least 0')
    .default(0),
});

const QuestionInputSchema = z.object({
  questionText: z
    .string({ message: 'Question text must be a string' })
    .trim()
    .min(1, 'Question text is required'),
  order: z
    .coerce
    .number({ message: 'Order must be a number' })
    .int('Order must be an integer')
    .min(0, 'Order must be at least 0')
    .default(0),
  points: z
    .coerce
    .number({ message: 'Points must be a number' })
    .int('Points must be an integer')
    .min(1, 'Points must be at least 1')
    .default(1),
  options: z
    .array(OptionInputSchema)
    .min(2, 'At least 2 options are required')
    .max(6, 'At most 6 options are allowed')
    .refine(
      (opts) => opts.filter((o) => o.isCorrect).length === 1,
      'Exactly one option must be marked as correct'
    ),
});

export const CreateQuizParamsSchema = z.object({
  title: z
    .string({ message: 'Title must be a string' })
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters long'),
  description: z
    .string({ message: 'Description must be a string' })
    .trim()
    .max(1000, 'Description must be at most 1000 characters long')
    .optional(),
  published: z.boolean({ message: 'Published must be a boolean' }).optional(),
  questions: z.array(QuestionInputSchema).min(1, 'At least one question is required'),
});
export type CreateQuizPayload = z.infer<typeof CreateQuizParamsSchema>;

export const UpdateQuizParamsSchema = z.object({
  title: z
    .string({ message: 'Title must be a string' })
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters long')
    .optional(),
  description: z
    .string({ message: 'Description must be a string' })
    .trim()
    .max(1000, 'Description must be at most 1000 characters long')
    .optional(),
  published: z.boolean({ message: 'Published must be a boolean' }).optional(),
  questions: z.array(QuestionInputSchema).min(1, 'At least one question is required').optional(),
});
export type UpdateQuizPayload = z.infer<typeof UpdateQuizParamsSchema>;

export const SubmitQuizAttemptParamsSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z
          .string({ message: 'Question ID must be a string' })
          .trim()
          .min(1, 'Question id is required'),
        answerOptionId: z
          .string({ message: 'Answer option ID must be a string' })
          .trim()
          .min(1, 'Answer option id is required'),
      })
    )
    .min(1, 'At least one answer is required'),
});
export type SubmitQuizAttemptPayload = z.infer<typeof SubmitQuizAttemptParamsSchema>;
