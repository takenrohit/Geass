import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { redis } from "./config/redis.js";
import { pool } from "./config/db.js";

const server = app.listen(env.PORT, () => {
    logger.info(`API listening on ${env.PORT} port`)
});

function shutdown(signal: string) {
    logger.info(`${signal} recieved, shutting down... `);
    server.close(async () => {
        await pool.end();
        redis.disconnect();
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
