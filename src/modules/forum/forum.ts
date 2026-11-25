import { z } from 'zod';

export const CreateForumParamsSchema = z.object({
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
});
export type CreateForumPayload = z.infer<typeof CreateForumParamsSchema>;

export const CreatePostParamsSchema = z.object({
  content: z
    .string({ message: 'Content must be a string' })
    .trim()
    .min(1, 'Content is required')
    .max(5000, 'Content must be at most 5000 characters long'),
});
export type CreatePostPayload = z.infer<typeof CreatePostParamsSchema>;

export const CreateReplyParamsSchema = z.object({
  content: z
    .string({ message: 'Content must be a string' })
    .trim()
    .min(1, 'Content is required')
    .max(5000, 'Content must be at most 5000 characters long'),
});
export type CreateReplyPayload = z.infer<typeof CreateReplyParamsSchema>;
