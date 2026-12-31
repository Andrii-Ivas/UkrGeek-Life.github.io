#!/usr/bin/env node
// Генерує ADMIN_PASSWORD_HASH і ADMIN_SESSION_SECRET для Vercel.
// Запуск на своєму компʼютері: node scripts/admin-hash.mjs
// Пароль ніде не зберігається і не друкується. Результат встав у Vercel → Settings → Environment Variables.
import { scryptSync, randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline';

const ask = (q) => new Promise((res) => {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = (s) => { if (s.startsWith(q)) rl.output.write(q); };
  rl.question(q, (a) => { rl.close(); process.stdout.write('\n'); res(a); });
});
const pw = await ask('Новий пароль адмінки (мінімум 14 символів): ');
if (pw.length < 14) { console.error('Закороткий пароль.'); process.exit(1); }
if (pw !== await ask('Ще раз: ')) { console.error('Паролі не збігаються.'); process.exit(1); }
const N = 32768, salt = randomBytes(16);
const hash = scryptSync(pw, salt, 32, { N, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });
console.log('\nADMIN_PASSWORD_HASH=' + ['scrypt', N, salt.toString('base64url'), hash.toString('base64url')].join('$'));
console.log('ADMIN_SESSION_SECRET=' + randomBytes(32).toString('base64url'));
