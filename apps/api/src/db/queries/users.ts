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

export type UserWithHash = PublicUser & { password_hash: string };

export async function findUserWithHashByEmail(email: string): Promise<UserWithHash | null> {
    const { rows } = await pool.query<UserWithHash>(
        `SELECT id, email, created_at, password_hash FROM users WHERE email = $1`,
        [email],
    );
    return rows[0] ?? null;
}

export async function findUserById(id: string): Promise<PublicUser | null> {
    const { rows } = await pool.query<PublicUser>(
        `SELECT id, email, created_at FROM users WHERE id = $1`,
        [id],
    );
    return rows[0] ?? null;
}