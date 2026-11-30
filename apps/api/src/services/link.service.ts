import { insertLink, type LinkRow } from "../db/queries/links.js";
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