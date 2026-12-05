import { pool } from "../../config/db.js";

export type PublicUser = {
    id: string;
    email: string;
    created_at: Date;
}

export async function insertUser(email: string, passwordHash: string): Promise<PublicUser> {
    const { rows } = await pool.query<PublicUser>(
        `INSERT INTO users (email, password_hash)
        VALUES( $1, $2)
        RETURNING id, email, created_at`,
        [email, passwordHash],
    );
    return rows[0];
}