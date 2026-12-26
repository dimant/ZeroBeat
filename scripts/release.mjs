// Builds the app and puts it up at https://zerobeat.ts.diman.dev.
//
//   pnpm release
//
// The server runs in the Docker container `zerobeat` (/opt/stacks/zerobeat/compose.yaml; a copy is in deploy/), which has the
// builds' folder and the data folder inside it and runs `current`. If the new build does not
// answer, the one before comes back.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const app = process.env.ZEROBEAT_APP ?? join(homedir(), '.local/share/zerobeat-app');
const container = process.env.ZEROBEAT_CONTAINER ?? 'zerobeat';
const KEEP = 5;

const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit' });
const point = (name) => {
	// Swapped in one step, so that `current` always names a whole build.
	symlinkSync(name, join(app, 'next'));
	renameSync(join(app, 'next'), join(app, 'current'));
};
const answers = () => {
	for (let i = 0; i < 20; i++) {
		try {
			execFileSync('docker', ['exec', container, 'node', '-e', "fetch('http://127.0.0.1:3000/healthz').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"], { stdio: 'ignore' });
			return true;
		} catch {
			execFileSync('sleep', ['1']);
		}
	}
	return false;
};

run('pnpm', 'run', 'check');
run('pnpm', 'test'); // builds, then tests the build that is about to go up

const name = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '');
mkdirSync(app, { recursive: true });
cpSync(join(root, 'build'), join(app, name), { recursive: true });
writeFileSync(join(app, name, 'package.json'), '{ "type": "module" }\n');
// The nightly backup's hook runs this inside the container.
cpSync(join(root, 'scripts/backup.mjs'), join(app, name, 'backup.mjs'));

const before = existsSync(join(app, 'current')) ? readlinkSync(join(app, 'current')) : null;
point(name);

let running = true;
try {
	execFileSync('docker', ['restart', container], { stdio: 'ignore' });
} catch {
	running = false;
	console.log(`Built ${name}. The container "${container}" does not exist yet: run "deploy zerobeat".`);
}
if (running && !answers()) {
	if (before) {
		point(before);
		execFileSync('docker', ['restart', container], { stdio: 'ignore' });
	}
	console.error(`Not released: ${name} did not answer.${before ? ` ${before} is back.` : ''}`);
	process.exit(1);
}
if (running) console.log(`Released ${name}.`);

const builds = readdirSync(app).filter((f) => /^\d{8}T\d{6}$/.test(f)).sort();
for (const old of builds.slice(0, -KEEP)) rmSync(join(app, old), { recursive: true });
