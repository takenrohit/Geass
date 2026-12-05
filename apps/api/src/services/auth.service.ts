import { insertUser, type PublicUser } from '../db/queries/users.js';
import { isUniqueViolation } from '../db/errors.js';
import { ConflictError } from '../errors.js';
import { hashPassword } from './password.service.js';

export async function signup(email: string, password: string): Promise<PublicUser> {
    const passwordHash = await hashPassword(password);
    try {
        return await insertUser(email, passwordHash);
    } catch (err) {
        if (isUniqueViolation(err)) throw new ConflictError('Email already registered');
        throw err;
    }
}