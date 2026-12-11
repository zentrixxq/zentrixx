import {fileURLToPath} from 'node:url';
import {openDatabase} from '../database.mjs';

const email = process.argv[2]?.trim().toLowerCase();
if (!email || process.argv.length !== 3) {
  console.error('Укажите email существующего аккаунта.');
  process.exit(1);
}

const database = process.env.ZENTRIXX_ACCOUNT_DB ??
  fileURLToPath(new URL('../.data/accounts.sqlite', import.meta.url));
const db = await openDatabase(database);
try {
  const account = await db.prepare('SELECT id FROM accounts WHERE email = ?').get(email);
  if (!account) {
    console.error('Аккаунт с таким email не найден. Роль не назначена.');
    process.exitCode = 1;
  } else {
    await db.prepare('INSERT INTO account_admins (account_id) VALUES (?) ON CONFLICT DO NOTHING').run(account.id);
    console.log('Роль администратора назначена существующему аккаунту.');
  }
} finally {
  await db.close();
}
