import { z } from 'zod';

export const CreateMediaParamsSchema = z.object({
  type: z.enum(['IMAGE', 'VIDEO', 'INFOGRAPHIC'], { message: 'Type must be IMAGE, VIDEO, or INFOGRAPHIC' }),
  title: z
    .string({ message: 'Title must be a string' })
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters long'),
  url: z
    .string({ message: 'URL must be a string' })
    .trim()
    .url('URL must be a valid URL'),
  articleId: z
    .string({ message: 'Article ID must be a string' })
    .trim()
    .min(1, 'Article ID cannot be empty')
    .optional(),
});
export type CreateMediaPayload = z.infer<typeof CreateMediaParamsSchema>;

export const UpdateMediaParamsSchema = CreateMediaParamsSchema.partial();
export type UpdateMediaPayload = z.infer<typeof UpdateMediaParamsSchema>;
