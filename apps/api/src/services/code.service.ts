import { customAlphabet } from "nanoid";

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const CODE_LENGTH = 7;

export const generateCode = customAlphabet(BASE62, CODE_LENGTH);