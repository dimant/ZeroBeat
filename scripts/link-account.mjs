// Ties an account from before people signed in with the diman.dev account to a person at the
// sign-in service, so that they find their practice. Run it on the server, as the owner of
// the data:
//
//   pnpm link-account <username here> <the person's id at the sign-in service>
//
// The id is what the sign-in service calls the person in its tokens (`sub`; the column of that
// name in its `users` table). An account is tied once. ZEROBEAT_DATA names another copy of the app.
import { homedir } from 'node:os';
import { join } from 'node:path';

process.env.ZEROBEAT_DATA ??= join(homedir(), '.local/share/zerobeat');
const { linkAccount } = await import('../src/lib/server/auth.ts');
const [username, sub] = process.argv.slice(2);

if (!username || !sub) {
	console.error('Usage: pnpm link-account <username here> <id at the sign-in service>');
	process.exit(1);
}
const result = linkAccount(username, sub);
console.log(result === 'linked' ? `${username} is tied to that person. They find their practice the next time they sign in.` : `Nothing was changed: ${result}.`);
process.exit(result === 'linked' ? 0 : 1);
