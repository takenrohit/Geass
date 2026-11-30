import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { redis } from '../src/config/redis.js';

afterAll(async () => {
    await pool.query(`DELETE FROM links WHERE original_url LIKE 'https://test.example/%'`);
    await pool.end();
    redis.disconnect();
});

describe('POST /api/links', () => {
    it('creates a short link', async () => {
        const res = await request(app)
            .post('/api/links')
            .send({ url: 'https://test.example/hello' });

        expect(res.status).toBe(201);
        expect(res.body.code).toMatch(/^[0-9A-Za-z]{7}$/);
        expect(res.body.shortUrl).toContain(res.body.code);
        expect(res.body.originalUrl).toBe('https://test.example/hello');
    });

    it('rejects an invalid URL', async () => {
        const res = await request(app).post('/api/links').send({ url: 'nope' });
        expect(res.status).toBe(400);
        expect(res.body.details[0].field).toBe('url');
    });

    it('rejects non-http protocols', async () => {
        const res = await request(app).post('/api/links').send({ url: 'javascript:alert(1)' });
        expect(res.status).toBe(400);
    });

    it('rejects a missing url', async () => {
        const res = await request(app).post('/api/links').send({});
        expect(res.status).toBe(400);
    });

    it('gives different codes for different requests', async () => {
        const a = await request(app).post('/api/links').send({ url: 'https://test.example/a' });
        const b = await request(app).post('/api/links').send({ url: 'https://test.example/b' });
        expect(a.body.code).not.toBe(b.body.code);
    });
});