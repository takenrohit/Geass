import type { Request, Response } from 'express';
import { env } from '../config/env.js';
import { createLink } from '../services/link.service.js';
import type { CreateLinkInput } from '../services/link.schema.js';

export async function createLinkHandler(req: Request, res: Response) {
    const { url } = req.body as CreateLinkInput;
    const link = await createLink(url);
    res.status(201).json({
        code: link.code,
        shortUrl: `${env.APP_BASE_URL}/${link.code}`,
        originalUrl: link.original_url,
    });
}