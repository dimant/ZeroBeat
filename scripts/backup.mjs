// Writes a consistent copy of the database to backup/zerobeat.db beside it, replacing the copy
// before. A plain file copy of a database that is being written can be
// unreadable, so the nightly backup takes this copy and never the live file.
//
//   pnpm backup                                       on the server, as the owner of the data
//   docker exec zerobeat node <build>/backup.mjs       what the backup-kit hook runs
//
// It stands alone (the release copies it next to the build), so it uses nothing from src/.
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const data = process.env.ZEROBEAT_DATA ?? join(homedir(), '.local/share/zerobeat');
const folder = join(data, 'backup');
const partial = join(folder, 'zerobeat.db.partial');

mkdirSync(folder, { recursive: true });
rmSync(partial, { force: true });
const db = new DatabaseSync(join(data, 'zerobeat.db'), { readOnly: true });
db.prepare('vacuum into ?').run(partial); // one whole, compacted file, taken in one read
db.close();

// Checked before it replaces the last good copy.
const copy = new DatabaseSync(partial, { readOnly: true });
const { integrity_check: verdict } = copy.prepare('pragma integrity_check').get();
const { n: users } = copy.prepare('select count(*) n from users').get();
copy.close();
if (verdict !== 'ok') {
	console.error(`Not kept: the copy fails its integrity check (${verdict}).`);
	process.exit(1);
}
renameSync(partial, join(folder, 'zerobeat.db'));
console.log(`Copied the database to ${join(folder, 'zerobeat.db')} (${users} users).`);
