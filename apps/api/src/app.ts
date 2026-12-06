import express, { type Request, type Response } from "express";
import { pinoHttp } from "pino-http";
import { logger } from './config/logger.js';
import { pool } from "./config/db.js";
import { redis } from "./config/redis.js";
import { linksRouter } from "./routes/links.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { redirectRouter } from "./routes/redirect.routes.js";
import { notFound } from "./middleware/notFound.js";
import { authRouter } from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";

export const app = express();

app.use(pinoHttp({ logger }));
app.use(express.json());

app.get('/health', async (req: Request, res: Response) => {
    try {
        await Promise.all([pool.query('SELECT 1'), redis.ping()]);
        res.json({ status: 'ok' });
    } catch (err) {
        req.log.error(err, 'health check failed');
        res.status(503).json({ status: 'unhealthy' });
    }
});

app.use(cookieParser());
app.use('/api/links', linksRouter);
app.use('/api/auth', authRouter);
app.use(redirectRouter);
app.use(notFound);
app.use(errorHandler);