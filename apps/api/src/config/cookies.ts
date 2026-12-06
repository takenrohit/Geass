import { env } from './env.js';

export const SESSION_COOKIE = 'sid';

const base = {
    httpOnly: true, // JavaScript can't read it, so XSS can't steal it
    secure: env.NODE_ENV === 'production', // HTTPS-only in prod; off locally so http works
    sameSite: 'lax',
    path: '/',
} as const;

export const sessionCookieOptions = { ...base, maxAge: env.SESSION_TTL_SECONDS * 1000 };
export const clearCookieOptions = base;