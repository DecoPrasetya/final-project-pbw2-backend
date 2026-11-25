import { z } from 'zod';

export const UpdateProfileParamsSchema = z.object({
  name: z
    .string({ message: 'Name must be a string' })
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters long')
    .optional(),
  avatar: z
    .string({ message: 'Avatar must be a string' })
    .trim()
    .url('Avatar must be a valid URL')
    .optional(),
});
export type UpdateProfilePayload = z.infer<typeof UpdateProfileParamsSchema>;
