// The built app, started as it runs in production and asked over HTTP. `pnpm test` builds first.
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COURSES } from '../src/lib/morse/lessons.ts';

let server: ChildProcess;
let origin: string;
let auth: typeof import('../src/lib/server/auth.ts');
let db: typeof import('../src/lib/server/db.ts');

const freePort = () =>
	new Promise<number>((resolve) => {
		const probe = createServer().listen(0, () => {
			const { port } = probe.address() as { port: number };
			probe.close(() => resolve(port));
		});
	});

beforeAll(async () => {
	const port = await freePort();
	origin = `http://localhost:${port}`;
	// This process opens the same database, to make links and look at what was stored.
	process.env.ZEROBEAT_DATA = mkdtempSync(join(tmpdir(), 'zerobeat-http-'));
	process.env.ZEROBEAT_URL = origin;
	auth = await import('../src/lib/server/auth.ts');
	db = await import('../src/lib/server/db.ts');
	server = spawn('node', ['build'], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', ORIGIN: origin }, stdio: 'ignore' });
	for (let i = 0; i < 100; i++) {
		if (await fetch(`${origin}/healthz`).then((r) => r.ok, () => false)) return;
		await new Promise((r) => setTimeout(r, 100));
	}
	throw new Error('The built app did not start. Run `pnpm build` first.');
}, 30_000);

afterAll(() => void server?.kill());

const get = (path: string) => fetch(origin + path, { redirect: 'manual', headers: { accept: 'text/html' } });

describe('a visitor', () => {
	it('gets the trainer without signing in', async () => {
		for (const path of ['/', '/lessons', '/settings', ...COURSES.map((c) => `/lessons/${c.id}`)]) {
			const response = await get(path);
			expect(response.status, path).toBe(200);
			expect(await response.text(), path).toContain('ZeroBeat');
		}
	});
	it('sees all ten lessons of a course', async () => {
		const html = await (await get('/lessons/intermediate')).text();
		for (const title of ['Telegraph Boy', 'Radio Relay', 'Graduation']) expect(html).toContain(title);
	});
	it('is told when a page does not exist', async () => {
		expect((await get('/lessons/expert')).status).toBe(404);
		expect((await get('/nothing')).status).toBe(404);
	});
});

describe('what the pages load', () => {
	it('is all served by the app, and kept by the browser for good: every voice clip, photograph and font', async () => {
		// Built under names made from their contents.
		const built = readdirSync('build/client/_app/immutable/assets');
		const count = (ending: string) => built.filter((f) => f.endsWith(ending)).length;
		expect({ clips: count('.mp3'), photographs: count('.webp'), covers: count('.jpg'), fonts: count('.woff2') }).toEqual({ clips: 40, photographs: 8, covers: 4, fonts: 3 });
		for (const file of built.filter((f) => /\.(mp3|webp|jpg|woff2)$/.test(f))) {
			const response = await get(`/_app/immutable/assets/${file}`);
			expect(response.status, file).toBe(200);
			expect(response.headers.get('cache-control'), file).toContain('immutable');
		}
		for (const file of ['/icon-180.png', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest', '/favicon.svg']) expect((await get(file)).status, file).toBe(200);

		// The pages point at them.
		const practice = await (await get('/')).text();
		const shown = practice.match(/\/_app\/immutable\/assets\/telegraph_boy-960[^"' ]*\.webp/)?.[0];
		expect(shown).toBeDefined();
		expect((await get(shown!)).status).toBe(200);
	});
	it('names no other site', async () => {
		const response = await get('/');
		const html = await response.text();
		expect(html).not.toMatch(/https?:\/\/(?!localhost)/);
		expect(response.headers.get('content-security-policy')).toContain("default-src 'self'");
	});
	it('carries the security headers', async () => {
		const headers = (await get('/')).headers;
		expect(headers.get('x-frame-options')).toBe('DENY');
		expect(headers.get('x-content-type-options')).toBe('nosniff');
		expect(headers.get('referrer-policy')).toBe('same-origin');
	});
});

describe('an account', () => {
	const PASSWORD = 'correct horse battery';

	/** A browser: keeps the session cookie and does not follow redirects. */
	function browser() {
		let cookie = '';
		const send = async (path: string, init: RequestInit = {}) => {
			const response = await fetch(origin + path, { redirect: 'manual', ...init, headers: { cookie, accept: 'text/html', ...init.headers } });
			for (const set of response.headers.getSetCookie()) {
				if (set.startsWith('session=')) cookie = set.includes('Max-Age=0') || set.startsWith('session=;') ? '' : set.split(';')[0];
			}
			return response;
		};
		return {
			get: (path: string) => send(path),
			/** Submits a form the way a browser without JavaScript does. */
			post: (path: string, fields: Record<string, string> = {}, from = origin) =>
				send(path, { method: 'POST', body: new URLSearchParams(fields), headers: { origin: from, 'content-type': 'application/x-www-form-urlencoded' } }),
			/** As `fetch` in the page does: it does not ask for a page. */
			json: (path: string, body: unknown) => send(path, { method: 'POST', body: JSON.stringify(body), headers: { origin, accept: '*/*', 'content-type': 'application/json' } }),
			put: (path: string, body: unknown) => send(path, { method: 'PUT', body: JSON.stringify(body), headers: { origin, 'content-type': 'application/json' } }),
			get cookie() {
				return cookie;
			}
		};
	}
	const invite = () => auth.linkUrl(auth.createLink('invite')).replace(origin, '');
	const stored = (username: string) => db.get<{ settings: string | null; daily_goal: number; timezone: string }>('select * from users where username_key = ?', username)!;

	it('is made from an invite link, with the goal chosen and what the browser kept as a visitor', async () => {
		const b = browser();
		const link = invite();
		expect(await (await b.get(link)).text()).toContain('Make your account');

		const kept = JSON.stringify({ sound: { wpm: 24, farnsworth: 9, frequency: 650, groupSize: 4, noise: 10 }, course: 'advanced', lesson: 3 });
		const joined = await b.post(link, { username: 'ana', password: PASSWORD, timezone: 'Europe/Sofia', goal: '15', kept });
		expect(joined.status).toBe(303);
		expect(joined.headers.get('location')).toBe('/');
		expect(b.cookie).toMatch(/^session=/);

		expect(stored('ana')).toMatchObject({ daily_goal: 15, timezone: 'Europe/Sofia' });
		expect(JSON.parse(stored('ana').settings!)).toEqual(JSON.parse(kept));
		const home = await (await b.get('/')).text();
		expect(home).toContain('0 of 15 minutes');
		expect(home).toContain('Sign out');

		// The link is spent.
		expect(await (await browser().get(link)).text()).toContain('This link no longer works');
		expect((await browser().post(link, { username: 'eve', password: PASSWORD })).status).toBe(410);
	});

	it('does not choke on rubbish kept by the browser', async () => {
		for (const [name, kept] of [['rubbish1', 'not json'], ['rubbish2', '{"sound":'], ['rubbish3', '[1,2]']]) {
			const joined = await browser().post(invite(), { username: name, password: PASSWORD, kept, goal: '999' });
			expect(joined.status, kept).toBe(303);
			expect(stored(name).daily_goal).toBe(10);
		}
	});

	it('says what is wrong with a username or password without using up the link', async () => {
		const b = browser();
		const link = invite();
		const short = await b.post(link, { username: 'ben', password: 'short' });
		expect(short.status).toBe(400);
		expect(await short.text()).toContain('too short');
		const taken = await b.post(link, { username: 'ANA', password: PASSWORD });
		expect(await taken.text()).toContain('That username is taken.');
		expect((await b.post(link, { username: 'ben', password: PASSWORD })).status).toBe(303);
	});

	it('signs in on a second device and finds the same settings there', async () => {
		const phone = browser();
		expect((await phone.post('/signin', { username: 'ana', password: 'wrong password!' })).status).toBe(400);
		expect((await phone.post('/signin', { username: 'ana', password: PASSWORD })).status).toBe(303);

		const saved = await phone.put('/settings', { sound: { wpm: 30, farnsworth: 30, frequency: 5000, groupSize: 5, noise: 0 }, course: 'sending', lesson: 8 });
		expect(saved.status).toBe(200);
		expect((await saved.json()).sound).toMatchObject({ wpm: 30, frequency: 1000 });

		const laptop = browser();
		await laptop.post('/signin', { username: 'ana', password: PASSWORD });
		const home = await (await laptop.get('/')).text();
		expect(home).toContain('Lake Erie Swing'); // lesson 8
		expect(home).toContain('30 wpm');
	});

	it('keeps one person’s settings from another, and from a visitor', async () => {
		const ben = browser();
		await ben.post('/signin', { username: 'ben', password: PASSWORD });
		expect(await (await ben.get('/')).text()).toContain('Telegraph Boy');
		await ben.put('/settings', { sound: { wpm: 12 }, course: 'beginner', lesson: 2 });
		expect(JSON.parse(stored('ana').settings!).sound.wpm).toBe(30);

		const visitor = browser();
		expect((await visitor.put('/settings', { sound: { wpm: 40 } })).status).toBe(401);
		expect(await (await visitor.get('/')).text()).not.toContain('Signed in as');
		expect(JSON.parse(stored('ana').settings!).sound.wpm).toBe(30);
	});

	it('records practice for somebody signed in, and for nobody else', async () => {
		const lesson = { course: 'beginner', lesson: 2, wpm: 15, farnsworth: 5 };
		expect((await browser().json('/practice', lesson)).status).toBe(401);

		const ben = browser();
		await ben.post('/signin', { username: 'ben', password: PASSWORD });
		expect((await ben.json('/practice', { course: 'nonsense', lesson: 2 })).status).toBe(400);
		expect((await ben.json('/practice', 'nonsense')).status).toBe(400);

		const opened = await (await ben.json('/practice', lesson)).json();
		expect(opened.today).toBe(0);
		await new Promise((done) => setTimeout(done, 1100));
		// An hour is claimed; about a second passed.
		const told = await (await ben.json('/practice', { ...lesson, id: opened.id, seconds: 3600 })).json();
		expect(told.id).toBe(opened.id);
		expect(told.today).toBeGreaterThanOrEqual(1);
		expect(told.today).toBeLessThanOrEqual(6);

		const home = await (await ben.get('/')).text();
		expect(home).toContain('0 of 10 minutes');
		expect(home).toContain('day streak');
		expect(db.get<{ n: number }>("select count(*) as n from practice_days where user_id = (select id from users where username_key = 'ana')")!.n).toBe(0);
		expect(await (await browser().get('/')).text()).not.toContain('day streak');
	});

	it('offers Copy mode to everybody and records it for somebody signed in', async () => {
		expect(await (await browser().get('/copy')).text()).toContain('Nothing is recorded without an account.');
		expect((await browser().json('/copy', { lesson: 1, sent: 'tean', typed: 'tean' })).status).toBe(401);

		const ben = browser();
		await ben.post('/signin', { username: 'ben', password: PASSWORD });
		expect(await (await ben.get('/copy')).text()).toContain('counts toward today');
		expect((await ben.json('/copy', { lesson: 1, sent: 'zzzz', typed: 'zzzz' })).status).toBe(400);
		const round = await (await ben.json('/copy', { lesson: 1, wpm: 15, farnsworth: 5, sent: 'tean', typed: 'teax' })).json();
		expect(round).toMatchObject({ groups: 1, chars: 4, correct: 3 });
		expect(await (await ben.get('/lessons/beginner')).text()).toContain('Copy 75%');
		expect(await (await browser().get('/lessons/beginner')).text()).not.toContain('Copy 75%');
	});

	it('shows Progress to the account it belongs to, and sends a visitor to sign in', async () => {
		const visitor = await browser().get('/progress');
		expect(visitor.status).toBe(303);
		expect(visitor.headers.get('location')).toBe('/signin?next=/progress');
		expect(await (await browser().get('/')).text()).not.toContain('href="/progress"');

		const ben = browser();
		const signedIn = await ben.post('/signin?next=/progress', { username: 'ben', password: PASSWORD });
		expect(signedIn.headers.get('location')).toBe('/progress');
		const page = await (await ben.get('/progress')).text();
		expect(page).toContain('1 of 38 copied'.replace('1', '4')); // t, e, a and n from the round above
		expect(page).toContain('The last five weeks: 0 days met the goal, 0 days had some practice.');
		expect(page).toContain('T: 1 of 1 copied');
		expect(page).toContain('Z: not yet copied');
		expect(await (await ben.get('/')).text()).toContain('href="/progress"');

		const ana = browser();
		await ana.post('/signin', { username: 'ana', password: PASSWORD });
		expect(await (await ana.get('/progress')).text()).toContain('0 of 38 copied');
	});

	it('changes the daily goal and the timezone from Settings', async () => {
		const ben = browser();
		await ben.post('/signin', { username: 'ben', password: PASSWORD });
		expect(await (await ben.get('/settings')).text()).toContain('Daily goal');
		expect((await ben.post('/settings?/practice', { goal: '20', timezone: 'Asia/Tokyo' })).status).toBe(200);
		expect(stored('ben')).toMatchObject({ daily_goal: 20, timezone: 'Asia/Tokyo' });
		expect(await (await ben.get('/')).text()).toContain('of 20 minutes');
		expect((await ben.post('/settings?/practice', { timezone: 'Mars/Olympus' })).status).toBe(400);
		expect(stored('ben').timezone).toBe('Asia/Tokyo');

		const visitor = browser();
		expect((await visitor.post('/settings?/practice', { goal: '5' })).status).toBe(401);
		expect(await (await visitor.get('/settings')).text()).not.toContain('Daily goal');
	});

	it('keeps the admin page from everybody but an administrator', async () => {
		expect((await browser().get('/admin')).status).toBe(404);
		const ben = browser();
		await ben.post('/signin', { username: 'ben', password: PASSWORD });
		expect((await ben.get('/admin')).status).toBe(404);
		expect((await ben.post('/admin?/invite', { note: 'a friend' })).status).toBe(404);
		expect(await (await ben.get('/settings')).text()).not.toContain('href="/admin"');
		expect(db.get<{ n: number }>("select count(*) as n from invites where note = 'a friend'")!.n).toBe(0);
	});

	it('lets an administrator invite, reset, lock and delete', async () => {
		const boss = browser();
		expect((await boss.post(auth.linkUrl(auth.adminLink()).replace(origin, ''), { username: 'boss', password: PASSWORD })).status).toBe(303);
		expect(await (await boss.get('/settings')).text()).toContain('href="/admin"');
		const page = await (await boss.get('/admin')).text();
		for (const name of ['ana', 'ben', 'boss']) expect(page).toContain(`<b>${name}</b>`);
		expect(page).toContain('people practised');

		// An invitation, shown once, that works.
		const made = await (await boss.post('/admin?/invite', { note: 'Carla' })).text();
		const link = made.match(/\/join\/[A-Za-z0-9_-]+/)![0];
		expect(made).toContain('Invitation for Carla');
		expect(await (await boss.get('/admin')).text()).not.toContain(link);
		expect((await browser().post(link, { username: 'carla', password: PASSWORD })).status).toBe(303);

		// One that is withdrawn stops working.
		const second = (await (await boss.post('/admin?/invite', { note: 'Dan' })).text()).match(/\/join\/[A-Za-z0-9_-]+/)![0];
		const open = db.get<{ id: number }>("select id from invites where note = 'Dan'")!;
		await boss.post('/admin?/cancel', { id: String(open.id) });
		expect(await (await browser().get(second)).text()).toContain('This link no longer works');

		// A reset link sets a new password.
		const carla = db.get<{ id: number }>("select id from users where username_key = 'carla'")!;
		const reset = (await (await boss.post('/admin?/reset', { id: String(carla.id) })).text()).match(/\/join\/[A-Za-z0-9_-]+/)![0];
		expect((await browser().post(reset, { password: 'another long password' })).status).toBe(303);
		expect((await browser().post('/signin', { username: 'carla', password: PASSWORD })).status).toBe(400);

		// A locked account is signed out and cannot sign in.
		const hers = browser();
		await hers.post('/signin', { username: 'carla', password: 'another long password' });
		await boss.post('/admin?/lock', { id: String(carla.id) });
		expect(await (await hers.get('/')).text()).not.toContain('Sign out');
		expect((await browser().post('/signin', { username: 'carla', password: 'another long password' })).status).toBe(403);
		await boss.post('/admin?/unlock', { id: String(carla.id) });
		expect((await browser().post('/signin', { username: 'carla', password: 'another long password' })).status).toBe(303);

		// Deleting needs the username typed, and spares administrators.
		expect((await boss.post('/admin?/delete', { id: String(carla.id), username: 'carl' })).status).toBe(400);
		const me = db.get<{ id: number }>("select id from users where username_key = 'boss'")!;
		expect((await boss.post('/admin?/delete', { id: String(me.id), username: 'boss' })).status).toBe(400);
		expect((await boss.post('/admin?/lock', { id: String(me.id) })).status).toBe(400);
		expect((await boss.post('/admin?/delete', { id: String(carla.id), username: 'carla' })).status).toBe(200);
		expect(db.get("select 1 from users where username_key = 'carla'")).toBeUndefined();
	});

	it('changes a password, exports the account and deletes it', async () => {
		const b = browser();
		await b.post(invite(), { username: 'erin', password: PASSWORD });
		const other = browser();
		await other.post('/signin', { username: 'erin', password: PASSWORD });
		await b.json('/copy', { lesson: 1, wpm: 15, farnsworth: 5, sent: 'tean', typed: 'tean' });

		expect((await browser().get('/settings/export')).status).toBe(401);
		const file = await b.get('/settings/export');
		expect(file.headers.get('content-disposition')).toBe('attachment; filename="zerobeat-erin.json"');
		const data = await file.json();
		expect(data.account.username).toBe('erin');
		expect(data.copyRounds).toEqual([expect.objectContaining({ lesson: 1, groups: 1, chars: 4, correct: 4 })]);
		expect(JSON.stringify(data)).not.toMatch(/password|hash|ben|ana/);

		const fields = { current: PASSWORD, password: 'a brand new password', confirm: 'a brand new password' };
		expect((await b.post('/settings?/password', { ...fields, current: 'not it at all' })).status).toBe(400);
		expect((await b.post('/settings?/password', { ...fields, confirm: 'something else!' })).status).toBe(400);
		expect((await b.post('/settings?/password', { ...fields, password: 'short', confirm: 'short' })).status).toBe(400);
		expect((await b.post('/settings?/password', fields)).status).toBe(200);
		// This browser stays signed in; the other one is signed out.
		expect(await (await b.get('/')).text()).toContain('Sign out');
		expect(await (await other.get('/')).text()).not.toContain('Sign out');
		expect((await browser().post('/signin', { username: 'erin', password: PASSWORD })).status).toBe(400);

		expect((await b.post('/settings?/delete', { password: PASSWORD })).status).toBe(400);
		expect((await browser().post('/settings?/delete', { password: 'a brand new password' })).status).toBe(401);
		expect((await b.post('/settings?/delete', { password: 'a brand new password' })).status).toBe(303);
		expect(db.get("select 1 from users where username_key = 'erin'")).toBeUndefined();
		expect(db.get<{ n: number }>('select count(*) as n from copy_rounds where user_id not in (select id from users)')!.n).toBe(0);
		expect(await (await b.get('/')).text()).not.toContain('Sign out');
	});

	it('refuses a form sent from another site', async () => {
		const b = browser();
		expect((await b.post('/signin', { username: 'ana', password: PASSWORD }, 'https://evil.example')).status).toBe(403);
		expect(b.cookie).toBe('');
	});

	it('signs out on the server, not only in the browser', async () => {
		const b = browser();
		await b.post('/signin', { username: 'ana', password: PASSWORD });
		const cookie = b.cookie;
		expect((await b.post('/signout')).status).toBe(303);
		expect(b.cookie).toBe('');
		const reused = await fetch(origin + '/', { headers: { cookie, accept: 'text/html' } });
		expect(await reused.text()).not.toContain('Signed in as');
	});

	it('is never kept by anything in between', async () => {
		expect((await get('/')).headers.get('cache-control')).toBe('private, no-store');
	});
});
