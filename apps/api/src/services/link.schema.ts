import { z } from "zod";
import { env } from "../config/env.js";

const ownHost = new URL(env.APP_BASE_URL).host;

function parseUrl(value: string): URL | null {
    try {
        return new URL(value);
    } catch {
        return null;
    }
}

export const createLinkSchema = z.object({
    url: z
        .string()
        .trim()
        .max(2048, 'URL too long')
        .url('invalid url, must be a valid!')
        .refine((u) => {
            const parsed = parseUrl(u);
            return parsed != null && ['http:', 'https:'].includes(parsed.protocol);
        },
            { message: 'only http and https urls allowed!' }
        )
        .refine((u) => parseUrl(u)?.host != ownHost, {
            message: 'cannot shorten links to this service'
        }),
});

export type CreateLinkInput = z.infer<typeof createLinkSchema>;