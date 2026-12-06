import type { Request, Response } from 'express';
import { signup, login } from '../services/auth.service.js';
import { createSession, destroySession } from '../services/session.service.js';
import { findUserById } from '../db/queries/users.js';
import { SESSION_COOKIE, sessionCookieOptions, clearCookieOptions } from '../config/cookies.js';
import { UnauthorizedError } from '../errors.js';
import type { SignupInput, LoginInput } from '../services/auth.schema.js';

export async function signupHandler(req: Request, res: Response) {
    const { email, password } = req.body as SignupInput;
    const user = await signup(email, password);
    res.status(201).json({ id: user.id, email: user.email });
}

export async function loginHandler(req: Request, res: Response) {
    const { email, password } = req.body as LoginInput;
    const user = await login(email, password);
    const old: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof old === 'string') await destroySession(old);

    const sid = await createSession(user.id);
    res.cookie(SESSION_COOKIE, sid, sessionCookieOptions);
    res.json({ id: user.id, email: user.email });
}

export async function logoutHandler(req: Request, res: Response) {
    const sid: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof sid === 'string') await destroySession(sid); // real revocation, server-side
    res.clearCookie(SESSION_COOKIE, clearCookieOptions);
    res.status(204).end();
}

export async function meHandler(req: Request, res: Response) {
    const user = await findUserById(req.user!.id);
    if (!user) throw new UnauthorizedError(); // account deleted while session lived
    res.json({ id: user.id, email: user.email });
}