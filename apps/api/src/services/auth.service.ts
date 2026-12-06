import { insertUser, type PublicUser } from '../db/queries/users.js';
import { isUniqueViolation } from '../db/errors.js';
import { ConflictError } from '../errors.js';
import { findUserWithHashByEmail } from '../db/queries/users.js';
import { UnauthorizedError } from '../errors.js';
import { hashPassword, verifyPassword } from './password.service.js';

export async function signup(email: string, password: string): Promise<PublicUser> {
    const passwordHash = await hashPassword(password);
    try {
        return await insertUser(email, passwordHash);
    } catch (err) {
        if (isUniqueViolation(err)) throw new ConflictError('Email already registered');
        throw err;
    }
}

const DUMMY_HASH = await hashPassword('dummy-password-for-timing');

export async function login(email: string, password: string): Promise<{ id: string; email: string }> {
    const user = await findUserWithHashByEmail(email);
    const ok = await verifyPassword(user?.password_hash ?? DUMMY_HASH, password);

    if (!user || !ok) throw new UnauthorizedError('Invalid email or password');
    return { id: user.id, email: user.email };
}
