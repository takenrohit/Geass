import { pool } from '../../config/db.js';
export type LinkRow = {
    id: string;
    user_id: string | null;
    code: string;
    original_url: string;
    is_active: boolean;
    expires_at: Date | null;
    created_at: Date;
};

export async function insertLink(
    code: string,
    originalUrl: string,
    userId: string | null = null,
): Promise<LinkRow> {
    const { rows } = await pool.query<LinkRow>(
        `INSERT INTO links (code, original_url, user_id)
         VALUES ($1,$2,$3)
         RETURNING *`,
        [code, originalUrl, userId],
    );
    return rows[0];
}

export async function findLink(code: string): Promise<LinkRow | null> {
    const { rows } = await pool.query<LinkRow>(
        `SELECT * FROM links WHERE code = $1`,
        [code],
    );
    return rows[0] ?? null;
}

export async function listLinksByUser(userId: string): Promise<LinkRow[]> {
    const { rows } = await pool.query<LinkRow>(
        `SELECT * FROM links WHERE user_id = $1 ORDER BY created_at DESC`,
        [userId],
    );
    return rows;
}

export async function deleteLinkForUser(id: string, userId: string): Promise<boolean> {
    const { rowCount } = await pool.query(
        `DELETE FROM links WHERE id = $1 AND user_id = $2`,
        [id, userId],
    );
    return (rowCount ?? 0) > 0;
}