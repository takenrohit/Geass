import type { Request, Response, NextFunction } from 'express';
import { SESSION_COOKIE } from '../config/cookies.js';
import { getSession } from '../services/session.service.js';
import { UnauthorizedError } from '../errors.js';

async function authenticate(req: Request): Promise<{ id: string } | null> {
    const sid: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof sid !== 'string' || sid.length === 0 || sid.length > 128) return null;

    const session = await getSession(sid);
    return session ? { id: session.userId } : null;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
    const user = await authenticate(req);
    if (!user) return next(new UnauthorizedError());
    req.user = user;
    next();
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
    const user = await authenticate(req);
    if (user) req.user = user;
    next();
}