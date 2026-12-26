// Prints a one-time link. Run it on the server, as the owner of the data:
//
//   pnpm invite-link [note]      a link that makes an ordinary account; works once, for 7 days
//   pnpm admin-link              a link that makes an administrator account
//   pnpm admin-link <username>   makes that user an administrator, unlocks the account and
//                                prints a link that sets a new password: the way back in
//
// Admin links work once, for 24 hours. ZEROBEAT_DATA and ZEROBEAT_URL name another copy of the app.
import { homedir } from 'node:os';
import { join } from 'node:path';

process.env.ZEROBEAT_DATA ??= join(homedir(), '.local/share/zerobeat');
process.env.ZEROBEAT_URL ??= 'https://zerobeat.ts.diman.dev';
const { adminLink, createLink, linkUrl } = await import('../src/lib/server/auth.ts');
const [kind, argument] = process.argv.slice(2);

try {
	if (kind === 'invite') console.log(`${linkUrl(createLink('invite', argument ?? 'invite-link'))}\nIt works once, for 7 days.`);
	else console.log(`${linkUrl(adminLink(argument))}\nIt works once, for 24 hours.`);
} catch (problem) {
	console.error(problem.message);
	process.exit(1);
}
