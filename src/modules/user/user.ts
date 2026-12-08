import { z } from 'zod';

export const UpdateProfileParamsSchema = z.object({
  name: z
    .string({ message: 'Name must be a string' })
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters long')
    .optional(),
  avatar: z
    .union([
      z.string({ message: 'Avatar must be a string' }).trim().url('Avatar must be a valid URL'),
      z.literal(''),
      z.null(),
    ])
    .transform((val) => (val === '' ? null : val))
    .optional(),
});
export type UpdateProfilePayload = z.infer<typeof UpdateProfileParamsSchema>;
