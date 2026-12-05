import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { redis } from '../src/config/redis.js';
import { hashPassword, verifyPassword } from '../src/services/password.service.js';

const DOMAIN = '@auth-test.example';
const PASSWORD = 'correct horse battery';

const signup = (email: string, password = PASSWORD) =>
    request(app).post('/api/auth/signup').send({ email, password });

afterAll(async () => {
    await pool.query(`DELETE FROM users WHERE email LIKE $1`, [`%${DOMAIN}`]);
    await pool.end();
    redis.disconnect();
});

describe('POST /api/auth/signup', () => {
    it('creates a user and never returns secrets', async () => {
        const res = await signup(`new${DOMAIN}`);
        expect(res.status).toBe(201);
        expect(res.body.email).toBe(`new${DOMAIN}`);
        expect(res.body.id).toBeDefined();
        expect(res.body).not.toHaveProperty('password');
        expect(res.body).not.toHaveProperty('password_hash');
    });

    it('normalizes email (trim + lowercase)', async () => {
        const res = await signup(`  Mixed.Case${DOMAIN.toUpperCase()}  `);
        expect(res.status).toBe(201);
        expect(res.body.email).toBe(`mixed.case${DOMAIN}`);
    });

    it('stores an argon2id hash', async () => {
        await signup(`hash${DOMAIN}`);
        const { rows } = await pool.query('SELECT password_hash FROM users WHERE email = $1', [
            `hash${DOMAIN}`,
        ]);
        expect(rows[0].password_hash).toMatch(/^\$argon2id\$/);
        expect(rows[0].password_hash).not.toContain(PASSWORD);
    });

    it('rejects a duplicate email with 409', async () => {
        await signup(`dupe${DOMAIN}`);
        const res = await signup(`DUPE${DOMAIN.toUpperCase()}`);
        expect(res.status).toBe(409);
        expect(res.body.error).toBe('Email already registered');
    });

    it('handles simultaneous signups: exactly one wins', async () => {
        const email = `race${DOMAIN}`;
        const results = await Promise.all([signup(email), signup(email)]);
        expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    });

    it('the database itself rejects case variant duplicates', async () => {
        await signup(`dbcase${DOMAIN}`);
        await expect(
            pool.query(`INSERT INTO users (email, password_hash) VALUES ($1, 'x')`, [`DBCASE${DOMAIN}`]),
        ).rejects.toMatchObject({ code: '23505' });
    });

    it('rejects a short password', async () => {
        const res = await signup(`short${DOMAIN}`, 'short');
        expect(res.status).toBe(400);
        expect(res.body.details[0].field).toBe('password');
    });

    it('rejects an invalid email', async () => {
        const res = await signup('nope');
        expect(res.status).toBe(400);
        expect(res.body.details[0].field).toBe('email');
    });

    it('rejects missing fields', async () => {
        const res = await request(app).post('/api/auth/signup').send({});
        expect(res.status).toBe(400);
    });
});

describe('password service', () => {
    it('verifies correct and rejects wrong passwords', async () => {
        const hash = await hashPassword('correct horse');
        expect(await verifyPassword(hash, 'correct horse')).toBe(true);
        expect(await verifyPassword(hash, 'wrong')).toBe(false);
    });

    it('salts: the same password hashes differently each time', async () => {
        const a = await hashPassword('same password');
        const b = await hashPassword('same password');
        expect(a).not.toBe(b);
    });

    it('treats a malformed hash as a mismatch instead of throwing', async () => {
        expect(await verifyPassword('not-a-hash', 'anything')).toBe(false);
    });
});