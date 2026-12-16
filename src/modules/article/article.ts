import { z } from 'zod';

export const CreateArticleParamsSchema = z.object({
  title: z
    .string({ message: 'Title must be a string' })
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters long'),
  excerpt: z
    .string({ message: 'Excerpt must be a string' })
    .trim()
    .max(500, 'Excerpt must be at most 500 characters long')
    .optional(),
  content: z
    .string({ message: 'Content must be a string' })
    .trim()
    .min(1, 'Content is required'),
  coverImage: z
    .string({ message: 'Cover image must be a string' })
    .trim()
    .url('Cover image must be a valid URL')
    .nullable()
    .optional(),
  published: z.boolean({ message: 'Published must be a boolean' }).optional(),
});
export type CreateArticlePayload = z.infer<typeof CreateArticleParamsSchema>;

export const UpdateArticleParamsSchema = CreateArticleParamsSchema.partial();
export type UpdateArticlePayload = z.infer<typeof UpdateArticleParamsSchema>;

export const ListArticleQuerySchema = z.object({
  page: z
    .coerce
    .number({ message: 'Page must be a number' })
    .int('Page must be an integer')
    .min(1, 'Page must be at least 1')
    .default(1),
  limit: z
    .coerce
    .number({ message: 'Limit must be a number' })
    .int('Limit must be an integer')
    .min(1, 'Limit must be at least 1')
    .max(50, 'Limit must be at most 50')
    .default(10),
  search: z
    .string({ message: 'Search must be a string' })
    .trim()
    .optional(),
});
export type ListArticleQueryPayload = z.infer<typeof ListArticleQuerySchema>;
