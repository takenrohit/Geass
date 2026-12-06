import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createHash } from 'node:crypto';
import { app } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { redis } from '../src/config/redis.js';

const DOMAIN = '@session-test.example';
const URL_BASE = 'https://session-test.example';
const PASSWORD = 'correct horse battery';

async function register(name: string) {
    const email = `${name}${DOMAIN}`;
    const res = await request(app).post('/api/auth/signup').send({ email, password: PASSWORD });
    expect(res.status).toBe(201);
    return { email, id: res.body.id as string };
}

async function loginAgent(email: string) {
    const agent = request.agent(app); // an agent stores cookies between requests
    const res = await agent.post('/api/auth/login').send({ email, password: PASSWORD });
    expect(res.status).toBe(200);
    return { agent, res };
}

function sidFrom(res: request.Response): string {
    const cookies = (res.headers['set-cookie'] as unknown as string[]) ?? [];
    const match = cookies.join(';').match(/sid=([^;]+)/);
    if (!match) throw new Error('no sid cookie in response');
    return match[1];
}

const redisKey = (sid: string) => `sess:${createHash('sha256').update(sid).digest('hex')}`;

afterAll(async () => {
    await pool.query(`DELETE FROM links WHERE original_url LIKE $1`, [`${URL_BASE}/%`]);
    await pool.query(`DELETE FROM users WHERE email LIKE $1`, [`%${DOMAIN}`]);
    await pool.end();
    redis.disconnect();
});

describe('POST /api/auth/login', () => {
    it('logs in, sets a hardened cookie, and returns no secrets', async () => {
        const { email } = await register('login1');
        const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ id: expect.any(String), email });

        const cookie = (res.headers['set-cookie'] as unknown as string[]).join(';');
        expect(cookie).toMatch(/HttpOnly/i);
        expect(cookie).toMatch(/SameSite=Lax/i);
    });

    it('stores only the hash of the session id in Redis', async () => {
        const { email } = await register('hashed');
        const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
        const sid = sidFrom(res);

        expect(await redis.get(`sess:${sid}`)).toBeNull(); // raw id is nowhere
        expect(await redis.get(redisKey(sid))).not.toBeNull(); // only the hash
        expect(await redis.ttl(redisKey(sid))).toBeGreaterThan(0); // and it expires
    });

    it('gives the same 401 for a wrong password and an unknown email', async () => {
        const { email } = await register('uniform');
        const wrong = await request(app).post('/api/auth/login').send({ email, password: 'nope-nope' });
        const unknown = await request(app)
            .post('/api/auth/login')
            .send({ email: `ghost${DOMAIN}`, password: PASSWORD });

        expect(wrong.status).toBe(401);
        expect(unknown.status).toBe(401);
        expect(wrong.body).toEqual(unknown.body);
    });

    it('accepts email in any case with surrounding spaces', async () => {
        const { email } = await register('casey');
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: `  ${email.toUpperCase()} `, password: PASSWORD });
        expect(res.status).toBe(200);
    });

    it('issues a fresh session id on every login', async () => {
        const { email } = await register('fresh');
        const a = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
        const b = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
        expect(sidFrom(a)).not.toBe(sidFrom(b));
    });

    it('rejects missing fields with 400', async () => {
        const res = await request(app).post('/api/auth/login').send({});
        expect(res.status).toBe(400);
    });
});

describe('sessions: me and logout', () => {
    it('rejects /me without a cookie', async () => {
        const res = await request(app).get('/api/auth/me');
        expect(res.status).toBe(401);
    });

    it('returns the logged-in user from /me', async () => {
        const { email, id } = await register('me1');
        const { agent } = await loginAgent(email);
        const res = await agent.get('/api/auth/me');
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ id, email });
    });

    it('rejects a forged or tampered cookie', async () => {
        const res = await request(app).get('/api/auth/me').set('Cookie', 'sid=not-a-real-session');
        expect(res.status).toBe(401);
    });

    it('logout revokes the session on the server, not just in the browser', async () => {
        const { email } = await register('bye');
        const { agent, res } = await loginAgent(email);
        const sid = sidFrom(res);

        expect((await agent.post('/api/auth/logout')).status).toBe(204);
        expect((await agent.get('/api/auth/me')).status).toBe(401);

        // replaying the OLD cookie by hand must also fail
        const replay = await request(app).get('/api/auth/me').set('Cookie', `sid=${sid}`);
        expect(replay.status).toBe(401);
    });

    it('deleting the Redis record logs the user out instantly', async () => {
        const { email } = await register('kicked');
        const { agent, res } = await loginAgent(email);

        await redis.del(redisKey(sidFrom(res)));
        expect((await agent.get('/api/auth/me')).status).toBe(401);
    });
});

describe('link ownership', () => {
    it('creates anonymous links with no owner', async () => {
        const res = await request(app).post('/api/links').send({ url: `${URL_BASE}/anon` });
        expect(res.status).toBe(201);
        const { rows } = await pool.query('SELECT user_id FROM links WHERE code = $1', [res.body.code]);
        expect(rows[0].user_id).toBeNull();
    });

    it('records the owner when logged in', async () => {
        const { email, id } = await register('owner1');
        const { agent } = await loginAgent(email);
        const res = await agent.post('/api/links').send({ url: `${URL_BASE}/owned` });
        const { rows } = await pool.query('SELECT user_id FROM links WHERE code = $1', [res.body.code]);
        expect(rows[0].user_id).toBe(id);
    });

    it('requires login to list links', async () => {
        const res = await request(app).get('/api/links');
        expect(res.status).toBe(401);
    });

    it('lists only my own links', async () => {
        const a = await loginAgent((await register('lista')).email);
        const b = await loginAgent((await register('listb')).email);
        const linkA = await a.agent.post('/api/links').send({ url: `${URL_BASE}/a` });
        const linkB = await b.agent.post('/api/links').send({ url: `${URL_BASE}/b` });

        const res = await a.agent.get('/api/links');
        const codes = res.body.map((l: { code: string }) => l.code);
        expect(res.status).toBe(200);
        expect(codes).toContain(linkA.body.code);
        expect(codes).not.toContain(linkB.body.code);
    });

    it("does not let user B delete user A's link (IDOR)", async () => {
        const a = await loginAgent((await register('idora')).email);
        const b = await loginAgent((await register('idorb')).email);
        const link = await a.agent.post('/api/links').send({ url: `${URL_BASE}/idor` });
        const { rows } = await pool.query('SELECT id FROM links WHERE code = $1', [link.body.code]);

        const res = await b.agent.delete(`/api/links/${rows[0].id}`);
        expect(res.status).toBe(404);

        const still = await pool.query('SELECT 1 FROM links WHERE id = $1', [rows[0].id]);
        expect(still.rowCount).toBe(1); // untouched
    });

    it('lets the owner delete their link', async () => {
        const a = await loginAgent((await register('delown')).email);
        const link = await a.agent.post('/api/links').send({ url: `${URL_BASE}/del` });
        const { rows } = await pool.query('SELECT id FROM links WHERE code = $1', [link.body.code]);

        expect((await a.agent.delete(`/api/links/${rows[0].id}`)).status).toBe(204);
        expect((await request(app).get(`/${link.body.code}`)).status).toBe(404);
    });

    it('returns 404, not 500, for a non-numeric id', async () => {
        const a = await loginAgent((await register('badid')).email);
        const res = await a.agent.delete('/api/links/not-a-number');
        expect(res.status).toBe(404);
    });
});