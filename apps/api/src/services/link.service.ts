import { date } from "zod";
import { insertLink, findLink, type LinkRow } from "../db/queries/links.js";
import { generateCode } from "./code.service.js";

const MAX_ATTEMPTS = 5;

function isUniqueViolation(err: unknown): boolean {
    return typeof err === 'object' && err !== null && 'code' in err && err.code === '23505';
}

export async function createLink(url: string, userId: string | null = null): Promise<LinkRow> {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            return await insertLink(generateCode(), url, userId);
        } catch (err) {
            if (!isUniqueViolation(err)) throw err;
        }
    }
    throw new Error(`youve reached max attempts, cannot generate after ${MAX_ATTEMPTS} attempts`)
}

export type ResolveResult =
    | { status: 'found', url: string }
    | { status: 'not found' }
    | { status: 'gone' }

export async function resolveLink(code: string): Promise<ResolveResult> {
    const link = await findLink(code);

    if (!link) return { status: 'not found' };

    const expires = link.expires_at != null && link.expires_at <= new Date();
    if (!link.is_active || expires) return { status: 'gone' };

    return { status: 'found', url: link.original_url };
} 