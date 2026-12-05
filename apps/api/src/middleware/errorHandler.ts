import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors.js';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
    if (err instanceof ZodError) {
        return res.status(400).json({
            error: 'Validation failed',
            details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
        });
    }

    if (err instanceof SyntaxError && 'body' in err) {
        return res.status(400).json({ error: 'Invalid JSON' });
    }

    if (err instanceof AppError) {
        return res.status(err.status).json({ error: err.message });
    }

    req.log.error(err, 'unhandled error');
    res.status(500).json({ error: 'internal server error' });
}