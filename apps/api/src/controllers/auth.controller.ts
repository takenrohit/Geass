import type { Request, Response } from 'express';
import { signup } from '../services/auth.service.js';
import type { SignupInput } from '../services/auth.schema.js';

export async function signupHandler(req: Request, res: Response) {
    const { email, password } = req.body as SignupInput;
    const user = await signup(email, password);
    res.status(201).json({ id: user.id, email: user.email });
}