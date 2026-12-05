import { z } from 'zod';

export const signupSchema = z.object({
    email: z.string().trim().toLowerCase()
        .max(254, 'email too long!')
        .email('must be a valid email!'),
    password: z.string()
        .min(8, 'password must atleast have 8 characters')
        .max(128, 'password must be equals to or smaller than 128 characters'),
});

export type SignupInput = z.infer<typeof signupSchema>;