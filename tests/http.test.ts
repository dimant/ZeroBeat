// The built app, started as it runs in production and asked over HTTP. `pnpm test` builds first.
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SPOKEN } from '../src/lib/morse/code.ts';
import { COURSES } from '../src/lib/morse/lessons.ts';

let server: ChildProcess;
let origin: string;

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
	it('is all served by the app: every voice clip, photograph and font', async () => {
		const files = [...Object.values(SPOKEN).map((n) => `/voice/${n}.wav`), ...COURSES.map((c) => `/img/${c.photo}.png`), '/fonts/libre-franklin-latin.woff2', '/fonts/old-standard-tt-400-latin.woff2', '/fonts/old-standard-tt-700-latin.woff2', '/favicon.svg'];
		expect(files).toHaveLength(48);
		for (const file of files) expect((await get(file)).status, file).toBe(200);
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
