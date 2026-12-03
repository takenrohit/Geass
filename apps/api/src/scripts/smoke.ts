import { insertLink, findLink } from "../db/queries/links.js";
import { pool } from "../config/db.js";

const code = 'test' + Date.now().toString(36);
const created = await insertLink(code, 'https://test.com');
console.log('inserted:', created);

const found = await findLink(code);
console.log('found:', found);

try {
    await insertLink(code, 'https://test.com');
} catch (err) {
    console.log('duplicate rejected, pg error code:', (err as { code?: string }).code);
}
await pool.end();