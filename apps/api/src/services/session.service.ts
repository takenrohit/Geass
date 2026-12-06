import { createHash, randomBytes } from 'node:crypto';
import { redis } from '../config/redis.js';
import { env } from '../config/env.js';

const key = (sid: string) => `sess:${createHash('sha256').update(sid).digest('hex')}`;

export async function createSession(userId: string): Promise<string> {
    const sid = randomBytes(32).toString('base64url'); // 256 bits of randomness
    await redis.set(key(sid), JSON.stringify({ userId }), 'EX', env.SESSION_TTL_SECONDS);
    return sid;
}

export async function getSession(sid: string): Promise<{ userId: string } | null> {
    const raw = await redis.get(key(sid));
    if (!raw) return null;
    try {
        const data = JSON.parse(raw) as { userId?: unknown };
        return typeof data.userId === 'string' ? { userId: data.userId } : null;
    } catch {
        return null;
    }
}

export async function destroySession(sid: string): Promise<void> {
    await redis.del(key(sid));
}