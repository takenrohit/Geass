import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { redis } from '../src/config/redis.js';
import { afterEach } from 'node:test';

const TARGET = 'https://redirect-test.example/target';

export async function seed(code: string, opts: { active?: boolean; expiresAt?: Date | null; } = {}) {
    await pool.query(
        `INSERT INTO links (code, original_url, is_active, expires_at)
        VALUES ($1,$2,$3,$4)`,
        [code, TARGET, opts.active ?? true, opts.expiresAt ?? null],
    );
}

afterAll(async () => {
    await pool.query(`DELETE FROM links WHERE original_url = $1`, [TARGET]);
    await pool.end();
    redis.disconnect();
});

describe('GET /:code', () => {
    it('redirects with 302 to the original URL', async () => {
        await seed('rtFound');
        const res = await request(app).get('/rtFound');
        expect(res.status).toBe(302);
        expect(res.headers.location).toBe(TARGET);
        expect(res.headers['cache-control']).toBe('no-store');
    });

    it('returns 404 for an unknown code', async () => {
        const res = await request(app).get('/rtNoSuchCode');
        expect(res.status).toBe(404);
    });
    it('returns 410 for an inactive link', async () => {
        await seed('rtInactive', { active: false });
        const res = await request(app).get('/rtInactive');
        expect(res.status).toBe(410);
    });

    it('returns 410 for an expired link', async () => {
        await seed('rtExpired', { expiresAt: new Date(Date.now() - 60_000) });
        const res = await request(app).get('/rtExpired');
        expect(res.status).toBe(410);
    });

    it('still redirects when expiry is in the future', async () => {
        await seed('rtFuture', { expiresAt: new Date(Date.now() + 3_600_000) });
        const res = await request(app).get('/rtFuture');
        expect(res.status).toBe(302);
    });

    it('returns 404 for paths that are not code-shaped', async () => {
        const res = await request(app).get('/favicon.ico');
        expect(res.status).toBe(404);
    });

    it('does not let /:code swallow /health', async () => {
        const res = await request(app).get('/health');
        expect(res.status).toBe(200);
    });

    it('works end to end: create then follow', async () => {
        const created = await request(app)
            .post('/api/links')
            .send({ url: 'https://redirect-test.example/target' });
        const res = await request(app).get(`/${created.body.code}`);
        expect(res.status).toBe(302);
        expect(res.headers.location).toBe(TARGET);
    });
})
