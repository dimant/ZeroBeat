// The built app, started as it runs in production and asked over HTTP. `pnpm test` builds first.
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serveProvider } from '@dimant/oauth-client/testing';
import { COURSES } from '../src/lib/morse/lessons.ts';

let server: ChildProcess;
let origin: string;
let db: typeof import('../src/lib/server/db.ts');
/** The sign-in service, as far as the app can tell: it runs here and signs people in as whoever the test says. */
let provider: Awaited<ReturnType<typeof serveProvider>>;
const SECRET = 'a-client-secret-for-the-tests';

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
	// This process opens the same database, to look at what was stored.
	process.env.ZEROBEAT_DATA = mkdtempSync(join(tmpdir(), 'zerobeat-http-'));
	db = await import('../src/lib/server/db.ts');
	provider = await serveProvider({ clientId: 'zerobeat', clientSecret: SECRET, redirectUri: `${origin}/auth/callback` });
	const env = { ...process.env, PORT: String(port), HOST: '127.0.0.1', ORIGIN: origin, AUTH_ISSUER: provider.issuer, AUTH_CLIENT_SECRET: SECRET, AUTH_COOKIE_SECRET: 'a cookie secret of at least 32 characters', AUTH_ADMIN_URL: 'https://people.example/admin' };
	server = spawn('node', ['build'], { env, stdio: 'ignore' });
	for (let i = 0; i < 100; i++) {
		if (await fetch(`${origin}/healthz`).then((r) => r.ok, () => false)) return;
		await new Promise((r) => setTimeout(r, 100));
	}
	throw new Error('The built app did not start. Run `pnpm build` first.');
}, 30_000);

afterAll(() => {
	server?.kill();
	provider?.close();
});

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
	/** A browser: keeps its cookies and does not follow redirects. */
	function browser() {
		const jar = new Map<string, string>();
		const send = async (path: string, init: RequestInit = {}) => {
			const cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
			const response = await fetch(origin + path, { redirect: 'manual', ...init, headers: { cookie, accept: 'text/html', ...init.headers } });
			for (const set of response.headers.getSetCookie()) {
				const [name, value] = set.split(';')[0].split(/=(.*)/s);
				if (value === '' || /max-age=0/i.test(set)) jar.delete(name);
				else jar.set(name, value);
			}
			return response;
		};
		const self = {
			get: (path: string) => send(path),
			/** Submits a form the way a browser without JavaScript does. */
			post: (path: string, fields: Record<string, string> = {}, from = origin) =>
				send(path, { method: 'POST', body: new URLSearchParams(fields), headers: { origin: from, 'content-type': 'application/x-www-form-urlencoded' } }),
			/** As `fetch` in the page does: it does not ask for a page. */
			json: (path: string, body: unknown) => send(path, { method: 'POST', body: JSON.stringify(body), headers: { origin, accept: '*/*', 'content-type': 'application/json' } }),
			put: (path: string, body: unknown) => send(path, { method: 'PUT', body: JSON.stringify(body), headers: { origin, 'content-type': 'application/json' } }),
			/**
			 * Signs in with the diman.dev account: off to the sign-in service, which here says yes
			 * at once to being `name` with these roles, and back with its answer.
			 */
			async signIn(name: string, roles = ['member'], next = '/', path = `/auth/login?next=${encodeURIComponent(next)}`) {
				const sent = await send(path);
				expect(sent.status).toBe(302);
				expect(sent.headers.get('location')).toMatch(new RegExp(`^${provider.issuer}/oauth/authorize\\?`));
				provider.person = { sub: `sub-${name}`, username: name, name, roles };
				const back = provider.callbackFor(sent.headers.get('location')!);
				return send(back.pathname + back.search);
			},
			jar
		};
		return self;
	}
	const stored = (username: string) => db.get<{ sub: string; settings: string | null; daily_goal: number; timezone: string }>('select * from users where username_key = ?', username)!;

	it('is made the first time somebody signs in with their diman.dev account', async () => {
		const b = browser();
		const home = await (await b.get('/')).text();
		expect(home).toContain('href="/auth/login');
		expect(home).toContain('This practice is not being recorded.');

		const back = await b.signIn('ana');
		expect(back.status).toBe(302);
		expect(back.headers.get('location')).toBe('/');
		// The row is made with the first page they open.
		const signedIn = await (await b.get('/')).text();
		expect(stored('ana')).toMatchObject({ sub: 'sub-ana', daily_goal: 10, timezone: 'UTC' });
		// The page is told to send the browser's timezone, which it does once.
		expect(signedIn).toMatch(/zoneGiven:\s*false/);
		expect((await b.post('/settings?/practice', { timezone: 'Europe/Sofia' })).status).toBe(200);
		expect(stored('ana').timezone).toBe('Europe/Sofia');
		expect(await (await b.get('/')).text()).toMatch(/zoneGiven:\s*true/);
		await b.post('/settings?/practice', { timezone: 'UTC' });
		expect(signedIn).toContain('0 of 10 minutes');
		expect(signedIn).toContain('Sign out');
		expect(signedIn).toContain('action="/auth/logout"');
	});

	it('keeps the sign-in in a cookie that scripts cannot read, and nothing of it in the database', async () => {
		const b = browser();
		const sent = await b.get('/auth/login');
		expect(sent.headers.getSetCookie().join()).toMatch(/auth_pending=[^;]+;.*HttpOnly/i);
		provider.person = { sub: 'sub-ana', username: 'ana', roles: ['member'] };
		const back = provider.callbackFor(sent.headers.get('location')!);
		const done = await b.get(back.pathname + back.search);
		expect(done.headers.getSetCookie().join()).toMatch(/auth=[^;]+;.*HttpOnly.*SameSite=Lax/i);
		const tables = db.all<{ name: string }>("select name from sqlite_master where type = 'table'").map((t) => t.name);
		expect(tables).not.toContain('sessions');
	});

	it('has no way in of its own any more', async () => {
		for (const path of ['/signin', '/join/abc', '/signout']) expect((await get(path)).status, path).toBe(404);
		expect((await browser().post('/signin', { username: 'ana', password: 'correct horse battery' })).status).toBe(404);
		// An answer from the sign-in service that nobody asked for signs nobody in.
		const b = browser();
		provider.person = { sub: 'sub-ana', username: 'ana', roles: ['member'] };
		const asked = await browser().get('/auth/login');
		const back = provider.callbackFor(asked.headers.get('location')!);
		expect((await b.get(back.pathname + back.search)).status).toBe(400);
		expect(await (await b.get('/')).text()).not.toContain('Sign out');
		// Nor does a cookie that was not made here.
		const forged = await fetch(origin + '/', { headers: { cookie: 'auth=forged', accept: 'text/html' } });
		expect(await forged.text()).not.toContain('Sign out');
	});

	it('signs in on a second device and finds the same settings there', async () => {
		const phone = browser();
		await phone.signIn('ana');
		const saved = await phone.put('/settings', { sound: { wpm: 30, farnsworth: 30, frequency: 5000, groupSize: 5, noise: 0 }, course: 'sending', lesson: 8 });
		expect(saved.status).toBe(200);
		expect((await saved.json()).sound).toMatchObject({ wpm: 30, frequency: 1000 });

		const laptop = browser();
		await laptop.signIn('ana');
		const home = await (await laptop.get('/')).text();
		expect(home).toContain('Lake Erie Swing'); // lesson 8
		expect(home).toContain('30 wpm');
	});

	it('keeps one person’s settings from another, and from a visitor', async () => {
		const ben = browser();
		await ben.signIn('ben');
		expect(await (await ben.get('/')).text()).toContain('Telegraph Boy');
		await ben.put('/settings', { sound: { wpm: 12 }, course: 'beginner', lesson: 2 });
		expect(JSON.parse(stored('ana').settings!).sound.wpm).toBe(30);

		const visitor = browser();
		expect((await visitor.put('/settings', { sound: { wpm: 40 } })).status).toBe(401);
		expect(JSON.parse(stored('ana').settings!).sound.wpm).toBe(30);
	});

	it('records practice for somebody signed in, and for nobody else', async () => {
		const lesson = { course: 'beginner', lesson: 2, wpm: 15, farnsworth: 5 };
		expect((await browser().json('/practice', lesson)).status).toBe(401);

		const ben = browser();
		await ben.signIn('ben');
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
		await ben.signIn('ben');
		expect(await (await ben.get('/copy')).text()).toContain('counts toward today');
		expect((await ben.json('/copy', { lesson: 1, sent: 'zzzz', typed: 'zzzz' })).status).toBe(400);
		const round = await (await ben.json('/copy', { lesson: 1, wpm: 15, farnsworth: 5, sent: 'tean', typed: 'teax' })).json();
		expect(round).toMatchObject({ groups: 1, chars: 4, correct: 3 });
		expect(await (await ben.get('/lessons/beginner')).text()).toContain('Copy 75%');
		expect(await (await browser().get('/lessons/beginner')).text()).not.toContain('Copy 75%');
	});

	it('shows Progress to the account it belongs to, and sends a visitor to sign in and back', async () => {
		const visitor = await browser().get('/progress');
		expect(visitor.status).toBe(303);
		expect(visitor.headers.get('location')).toBe('/auth/login?next=/progress');
		expect(await (await browser().get('/')).text()).not.toContain('href="/progress"');

		const ben = browser();
		const signedIn = await ben.signIn('ben', ['member'], '/progress');
		expect(signedIn.headers.get('location')).toBe('/progress');
		const page = await (await ben.get('/progress')).text();
		expect(page).toContain('4 of 38 copied'); // t, e, a and n from the round above
		expect(page).toContain('The last five weeks: 0 days met the goal, 0 days had some practice.');
		expect(page).toContain('T: 1 of 1 copied');
		expect(page).toContain('Z: not yet copied');
		expect(await (await ben.get('/')).text()).toContain('href="/progress"');

		const ana = browser();
		await ana.signIn('ana');
		expect(await (await ana.get('/progress')).text()).toContain('0 of 38 copied');
		// Never somewhere else afterwards, whatever the address asked for.
		expect((await browser().signIn('ana', ['member'], 'https://evil.example/')).headers.get('location')).toBe('/');
	});

	it('changes the daily goal and the timezone from Settings', async () => {
		const ben = browser();
		await ben.signIn('ben');
		const page = await (await ben.get('/settings')).text();
		expect(page).toContain('Daily goal');
		// The password is not looked after here.
		expect(page).toContain(`href="${provider.issuer}/account"`);
		expect(page).not.toContain('type="password"');
		expect((await ben.post('/settings?/practice', { goal: '20', timezone: 'Asia/Tokyo' })).status).toBe(200);
		expect(stored('ben')).toMatchObject({ daily_goal: 20, timezone: 'Asia/Tokyo' });
		expect(await (await ben.get('/')).text()).toContain('of 20 minutes');
		expect((await ben.post('/settings?/practice', { timezone: 'Mars/Olympus' })).status).toBe(400);
		expect(stored('ben').timezone).toBe('Asia/Tokyo');

		const visitor = browser();
		expect((await visitor.post('/settings?/practice', { goal: '5' })).status).toBe(401);
		expect(await (await visitor.get('/settings')).text()).not.toContain('Daily goal');
	});

	it('keeps the admin page from everybody but those the sign-in service calls administrators', async () => {
		expect((await browser().get('/admin')).status).toBe(404);
		const ben = browser();
		await ben.signIn('ben');
		expect((await ben.get('/admin')).status).toBe(404);
		expect((await ben.post('/admin?/delete', { id: '1', username: 'ana' })).status).toBe(404);
		expect(await (await ben.get('/settings')).text()).not.toContain('href="/admin"');
		expect(stored('ana')).toBeDefined();
		// Nothing kept here makes an administrator: only the role does.
		db.run("update users set is_admin = 1 where username_key = 'ben'");
		const again = browser();
		await again.signIn('ben');
		expect((await again.get('/admin')).status).toBe(404);
	});

	it('shows an administrator who practises, and lets them delete what is kept for somebody', async () => {
		const boss = browser();
		await boss.signIn('boss', ['member', 'admin']);
		expect(await (await boss.get('/settings')).text()).toContain('href="/admin"');
		const page = await (await boss.get('/admin')).text();
		for (const name of ['ana', 'ben', 'boss']) expect(page).toContain(`<b>${name}</b>`);
		expect(page).toContain('people practised');
		// Letting people in is done at the sign-in service.
		expect(page).toContain('href="https://people.example/admin"');
		for (const gone of ['?/invite', '?/reset', '?/lock']) {
			expect(page).not.toContain(gone);
			expect((await boss.post(`/admin${gone}`, { id: '1' })).status).toBe(404);
		}

		const hers = browser();
		await hers.signIn('carla');
		await hers.get('/');
		const carla = db.get<{ id: number }>("select id from users where username_key = 'carla'")!;
		// Deleting needs the username typed, and spares administrators.
		expect((await boss.post('/admin?/delete', { id: String(carla.id), username: 'carl' })).status).toBe(400);
		const me = db.get<{ id: number }>("select id from users where username_key = 'boss'")!;
		expect((await boss.post('/admin?/delete', { id: String(me.id), username: 'boss' })).status).toBe(400);
		expect((await boss.post('/admin?/delete', { id: String(carla.id), username: 'carla' })).status).toBe(200);
		expect(db.get("select 1 from users where username_key = 'carla'")).toBeUndefined();

		// The role taken away at the sign-in service closes the page at the next refresh at the latest;
		// here, at the next sign-in.
		const demoted = browser();
		await demoted.signIn('boss', ['member']);
		expect((await demoted.get('/admin')).status).toBe(404);
	});

	it('exports what is kept for somebody, and deletes it only for somebody who has just signed in', async () => {
		const b = browser();
		// Signed in an hour ago, as far as the sign-in service says.
		provider.claims = { auth_time: Math.floor(Date.now() / 1000) - 3600 };
		await b.signIn('erin');
		provider.claims = {};
		await b.json('/copy', { lesson: 1, wpm: 15, farnsworth: 5, sent: 'tean', typed: 'tean' });

		expect((await browser().get('/settings/export')).status).toBe(401);
		const file = await b.get('/settings/export');
		expect(file.headers.get('content-disposition')).toBe('attachment; filename="zerobeat-erin.json"');
		const data = await file.json();
		expect(data.account.username).toBe('erin');
		expect(data.copyRounds).toEqual([expect.objectContaining({ lesson: 1, groups: 1, chars: 4, correct: 4 })]);
		expect(JSON.stringify(data)).not.toMatch(/password|hash|sub-|ben|ana/);

		expect((await browser().post('/settings?/delete')).status).toBe(401);
		const stale = await b.post('/settings?/delete');
		expect(stale.status).toBe(403);
		expect(await stale.text()).toContain('href="/auth/login?again&amp;next=/settings"');
		expect(stored('erin')).toBeDefined();

		// Asked to sign in again, the app asks the sign-in service for exactly that.
		const asked = await b.get('/auth/login?again&next=/settings');
		expect(new URL(asked.headers.get('location')!).searchParams.get('prompt')).toBe('login');
		provider.person = { sub: 'sub-erin', username: 'erin', roles: ['member'] };
		const back = provider.callbackFor(asked.headers.get('location')!);
		expect((await b.get(back.pathname + back.search)).headers.get('location')).toBe('/settings');

		const gone = await b.post('/settings?/delete');
		// On to signing out, sent again as it was.
		expect(gone.status).toBe(307);
		expect(gone.headers.get('location')).toBe('/auth/logout');
		expect(db.get("select 1 from users where username_key = 'erin'")).toBeUndefined();
		expect(db.get<{ n: number }>('select count(*) as n from copy_rounds where user_id not in (select id from users)')!.n).toBe(0);
		expect((await b.post('/auth/logout')).status).toBe(303);
		expect(await (await b.get('/')).text()).not.toContain('Sign out');
		expect(db.get("select 1 from users where username_key = 'erin'")).toBeUndefined();
	});

	it('refuses a form sent from another site', async () => {
		const b = browser();
		await b.signIn('ana');
		expect((await b.post('/settings?/practice', { goal: '20' }, 'https://evil.example')).status).toBe(403);
		expect((await b.post('/settings?/delete', {}, 'https://evil.example')).status).toBe(403);
		expect(stored('ana').daily_goal).toBe(10);
	});

	it('signs out at the sign-in service too, not only in the browser', async () => {
		const b = browser();
		await b.signIn('ana');
		const before = provider.revoked.length;
		const out = await b.post('/auth/logout');
		expect(out.status).toBe(303);
		// The sign-in there is ended, and the browser is sent there to end its own.
		expect(provider.revoked.length).toBe(before + 1);
		expect(out.headers.get('location')).toMatch(new RegExp(`^${provider.issuer}/oauth/logout\\?`));
		expect(b.jar.has('auth')).toBe(false);
		expect(await (await b.get('/')).text()).not.toContain('Sign out');
	});

	it('is never kept by anything in between', async () => {
		expect((await get('/')).headers.get('cache-control')).toBe('private, no-store');
	});
});
