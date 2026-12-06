import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { createLink, resolveLink } from '../services/link.service.js';
import type { CreateLinkInput } from '../services/link.schema.js';
import { listLinksByUser, deleteLinkForUser } from '../db/queries/links.js';
import { NotFoundError } from '../errors.js';
const CODE_PATTERN = /^[0-9A-Za-z_-]{1,32}$/;

export async function createLinkHandler(req: Request, res: Response) {
    const { url } = req.body as CreateLinkInput;
    const link = await createLink(url, req.user?.id ?? null);

    res.status(201).json({
        code: link.code,
        shortUrl: `${env.APP_BASE_URL}/${link.code}`,
        originalUrl: link.original_url,
    });
}

export async function redirectHandler(req: Request, res: Response, next: NextFunction) {
    const code = req.params.code as string;

    if (!CODE_PATTERN.test(code)) return next();

    const result = await resolveLink(code);

    switch (result.status) {
        case 'found':
            res.set('Cache-Control', 'no-store');
            return res.redirect(302, result.url);
        case 'gone':
            return res.status(410).json({ error: 'this link has expired os disabled' });
        case 'not found':
            return res.status(404).json({ error: 'link not found' });
    }
}

export async function listMyLinksHandler(req: Request, res: Response) {
    const links = await listLinksByUser(req.user!.id);
    res.json(
        links.map((l) => ({
            id: l.id,
            code: l.code,
            shortUrl: `${env.APP_BASE_URL}/${l.code}`,
            originalUrl: l.original_url,
            isActive: l.is_active,
            expiresAt: l.expires_at,
            createdAt: l.created_at,
        })),
    );
}

export async function deleteMyLinkHandler(req: Request, res: Response) {
    const id = req.params.id as string;
    if (!/^\d{1,18}$/.test(id)) throw new NotFoundError('Link not found');

    const deleted = await deleteLinkForUser(id, req.user!.id);
    if (!deleted) throw new NotFoundError('Link not found');
    res.status(204).end();
}