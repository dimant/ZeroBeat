import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from './auth.ts';
import { DAY, HOUR, MINUTE, PASSWORD, START, advance, freshDatabase } from './testing.ts';

let auth: typeof import('./auth.ts');
let db: typeof import('./db.ts');

beforeAll(async () => {
	freshDatabase();
	auth = await import('./auth.ts');
	db = await import('./db.ts');
});
beforeEach(() => vi.setSystemTime(START));

/** Joins through an invite, as a new person would. */
async function join(username: string, timezone = 'UTC'): Promise<User> {
	const user = await auth.redeem(auth.createLink('invite'), username, PASSWORD, timezone);
	if ('error' in user) throw new Error(user.error);
	return user;
}
const row = (username: string) => db.get<Record<string, unknown>>('select * from users where username_key = ?', username.toLowerCase())!;
const lock = (user: User, locked = true) => db.run('update users set is_locked = ? where id = ?', locked ? 1 : 0, user.id);

describe('joining by invitation', () => {
	it('creates an account from an invite link, with the browser’s timezone', async () => {
		const token = auth.createLink('invite', 'Hannah, choir');
		expect(auth.linkFor(token)).toEqual({ kind: 'invite' });

		const user = await auth.redeem(token, 'Hannah', PASSWORD, 'Europe/Sofia');

		expect(user).toMatchObject({ username: 'Hannah', isAdmin: false, timezone: 'Europe/Sofia' });
		expect(row('hannah')).toMatchObject({ username: 'Hannah', username_key: 'hannah', joined_on: '2027-03-10', is_admin: 0 });
	});

	it.each(['Mars/Olympus_Mons', '', null, undefined])('saves a missing or invalid timezone (%s) as UTC', async (timezone) => {
		const name = `tz${String(timezone).replace(/\W/g, '')}`;
		expect(await auth.redeem(auth.createLink('invite'), name, PASSWORD, timezone)).toMatchObject({ timezone: 'UTC' });
	});

	it('records the join date in the user’s timezone', async () => {
		await join('kiri', 'Pacific/Kiritimati'); // noon UTC on the 10th is already the 11th there
		expect(row('kiri').joined_on).toBe('2027-03-11');
	});

	it.each(['a', 'has space', 'émile', 'this-username-is-far-too-long-1', 'semi;colon', ''])('refuses the username "%s" by name', async (username) => {
		const token = auth.createLink('invite');
		expect(await auth.redeem(token, username, PASSWORD)).toMatchObject({ field: 'username', error: expect.stringContaining('not allowed') });
		expect(auth.linkFor(token)).toBeDefined(); // a mistake does not use up the link
	});

	it.each(['ab', 'Mira.T_2-x', 'thirty-characters-long-name-30'])('allows the username "%s"', async (username) => {
		expect(await auth.redeem(auth.createLink('invite'), username, PASSWORD)).toMatchObject({ username });
	});

	it('refuses a taken username regardless of case, without using up the link', async () => {
		await join('mira');
		const token = auth.createLink('invite');
		expect(await auth.redeem(token, 'MIRA', PASSWORD)).toEqual({ field: 'username', error: 'That username is taken.' });
		expect(await auth.redeem(token, 'mira2', PASSWORD)).toMatchObject({ username: 'mira2' });
	});

	it('is refused by the database itself for two usernames that differ only in case', () => {
		expect(() =>
			db.run("insert into users (username, username_key, password_hash, joined_on) values ('Mira', 'mira', 'x', '2027-03-10')")
		).toThrow(/UNIQUE/i);
	});

	it('refuses a password under 10 characters by name, without using up the link', async () => {
		const token = auth.createLink('invite');
		expect(await auth.redeem(token, 'shorty', '123456789')).toMatchObject({ field: 'password', error: expect.stringContaining('too short') });
		expect(await auth.redeem(token, 'shorty', '1234567890')).toMatchObject({ username: 'shorty' });
	});

	it('lets an invite link be used once', async () => {
		const token = auth.createLink('invite');
		await auth.redeem(token, 'once', PASSWORD);
		expect(auth.linkFor(token)).toBeUndefined();
		expect(await auth.redeem(token, 'twice', PASSWORD)).toEqual({ field: 'form', error: 'This link has been used or has expired. Ask for a new one.' });
		expect(db.get('select 1 from users where username_key = ?', 'twice')).toBeUndefined();
	});

	it('lets an invite link be used for 7 days', async () => {
		const token = auth.createLink('invite');
		advance(7 * DAY - MINUTE);
		expect(auth.linkFor(token)).toBeDefined();
		advance(2 * MINUTE);
		expect(auth.linkFor(token)).toBeUndefined();
		expect(await auth.redeem(token, 'late', PASSWORD)).toMatchObject({ field: 'form' });
	});

	it('treats a made-up link like a used one', async () => {
		expect(auth.linkFor('not-a-real-token')).toBeUndefined();
		expect(await auth.redeem('not-a-real-token', 'nobody', PASSWORD)).toMatchObject({ field: 'form' });
	});

	it('stores only a hash of a link’s token, and builds the link from the public address', () => {
		const token = auth.createLink('invite', 'hash check');
		expect(token.length).toBeGreaterThanOrEqual(43); // 256 bits
		const stored = db.get<{ token_hash: string }>("select token_hash from invites where note = 'hash check'")!;
		expect(stored.token_hash).not.toContain(token);
		expect(stored.token_hash).toMatch(/^[0-9a-f]{64}$/);
		expect(auth.linkUrl(token)).toBe(`https://zerobeat.example/join/${token}`);
	});
});

describe('signing in', () => {
	let mira: User;
	beforeAll(async () => {
		mira = await join('Nora');
	});

	it('works with the right password, whatever the case of the username', async () => {
		expect(await auth.signIn(' nORA ', PASSWORD, 'a1')).toEqual(mira);
	});

	it('fails the same way for a wrong password and an unknown username', async () => {
		expect(await auth.signIn('nora', 'not the password', 'a1')).toBeUndefined();
		expect(await auth.signIn('nobody', PASSWORD, 'a1')).toBeUndefined();
		expect(await auth.signIn('', '', 'a1')).toBeUndefined();
	});

	it('stores passwords and session tokens only as hashes', () => {
		expect(String(row('nora').password_hash)).toMatch(/^scrypt\$/);
		expect(String(row('nora').password_hash)).not.toContain(PASSWORD);
		const { token } = auth.startSession(mira.id);
		const stored = db.all<{ token_hash: string }>('select token_hash from sessions where user_id = ?', mira.id);
		expect(stored.some((s) => s.token_hash.includes(token))).toBe(false);
		auth.endSessions(mira.id);
	});

	it('starts a session that signing out ends on the server', () => {
		const { token, expires } = auth.startSession(mira.id);
		expect(expires).toEqual(new Date('2027-04-09T12:00:00Z')); // 30 days
		expect(auth.userFor(token)?.user).toEqual(mira);
		expect(auth.userFor('made-up')).toBeUndefined();
		expect(auth.userFor(undefined)).toBeUndefined();

		auth.endSession(token);
		expect(auth.userFor(token)).toBeUndefined();
	});

	it('keeps a session for 30 days from the last visit', () => {
		const { token } = auth.startSession(mira.id);
		advance(20 * DAY);
		expect(auth.userFor(token)).toMatchObject({ user: mira, renewed: new Date('2027-04-29T12:00:00Z') });
		advance(20 * DAY);
		expect(auth.userFor(token)?.user).toEqual(mira);
		advance(29 * DAY);
		expect(auth.userFor(token)?.user).toEqual(mira);
	});

	it('pushes a session’s end out at most once a day', () => {
		const { token } = auth.startSession(mira.id);
		advance(HOUR);
		expect(auth.userFor(token)?.renewed).toBeUndefined();
		advance(DAY);
		expect(auth.userFor(token)?.renewed).toBeDefined();
		expect(auth.userFor(token)?.renewed).toBeUndefined();
	});

	it('ends a session after 30 days without a visit', () => {
		const { token } = auth.startSession(mira.id);
		advance(30 * DAY + 1000);
		expect(auth.userFor(token)).toBeUndefined();
	});

	it('stores timestamps as UTC and dates as plain dates', () => {
		auth.endSessions(mira.id); // those of the tests above, which moved the clock
		auth.startSession(mira.id);
		const session = db.get<{ created_at: string; expires_at: string }>('select * from sessions where user_id = ?', mira.id)!;
		expect(session.created_at).toBe('2027-03-10T12:00:00.000Z');
		expect(session.expires_at).toBe('2027-04-09T12:00:00.000Z');
		expect(row('nora').joined_on).toBe('2027-03-10');
	});
});

describe('too many attempts', () => {
	it('pauses sign-in for a username after 8 failures, for 15 minutes', async () => {
		await join('grace');
		for (let i = 0; i < 7; i++) await auth.signIn('Grace', 'wrong password', `g${i}`);
		expect(auth.blocked('grace', 'elsewhere')).toBe(false);
		await auth.signIn('grace', 'wrong password', 'g7');
		expect(auth.blocked('GRACE', 'elsewhere')).toBe(true);
		expect(auth.blocked('mira', 'elsewhere')).toBe(false);

		advance(15 * MINUTE + 1000);
		expect(auth.blocked('grace', 'elsewhere')).toBe(false);
		expect(await auth.signIn('grace', PASSWORD, 'elsewhere')).toMatchObject({ username: 'grace' });
	});

	it('clears a username’s failures when it signs in', async () => {
		await join('heidi');
		for (let round = 0; round < 2; round++) {
			for (let i = 0; i < 7; i++) await auth.signIn('heidi', 'wrong password', `h${round}${i}`);
			expect(await auth.signIn('heidi', PASSWORD, 'h')).toMatchObject({ username: 'heidi' });
		}
		expect(auth.blocked('heidi', 'h')).toBe(false);
	});

	it('pauses sign-in from an address after 30 failures', async () => {
		for (let i = 0; i < 29; i++) await auth.signIn(`guess${i}`, 'wrong password', 'one-address');
		expect(auth.blocked('anyone', 'one-address')).toBe(false);
		await auth.signIn('guess29', 'wrong password', 'one-address');
		expect(auth.blocked('anyone', 'one-address')).toBe(true);
		expect(auth.blocked('anyone', 'another-address')).toBe(false);
	});
});

describe('locked accounts', () => {
	it('are told so only when the password was right', async () => {
		const bob = await join('bob');
		lock(bob);
		expect(await auth.signIn('bob', 'not the password', 'b')).toBeUndefined();
		expect(await auth.signIn('bob', PASSWORD, 'b')).toBe('locked');
		expect(auth.isLocked(bob.id)).toBe(true);
	});

	it('are signed out everywhere', async () => {
		const carol = await join('carol');
		const { token } = auth.startSession(carol.id);
		lock(carol);
		expect(auth.userFor(token)).toBeUndefined();
	});
});

describe('forgotten password', () => {
	it('sets a new password for the link’s user, whatever name is sent', async () => {
		const dave = await join('dave');
		const token = auth.createLink('reset', '', dave.id);
		expect(auth.linkFor(token)).toEqual({ kind: 'reset', username: 'dave', userId: dave.id });

		expect(await auth.redeem(token, 'someone-else', 'a brand new password')).toEqual(dave);

		expect(await auth.signIn('dave', PASSWORD, 'd')).toBeUndefined();
		expect(await auth.signIn('dave', 'a brand new password', 'd')).toEqual(dave);
		expect(db.get('select 1 from users where username_key = ?', 'someone-else')).toBeUndefined();
	});

	it('ends all of the user’s sessions', async () => {
		const erin = await join('erin');
		const [phone, laptop] = [auth.startSession(erin.id), auth.startSession(erin.id)];
		await auth.redeem(auth.createLink('reset', '', erin.id), '', 'a brand new password');
		expect(auth.userFor(phone.token)).toBeUndefined();
		expect(auth.userFor(laptop.token)).toBeUndefined();
	});

	it('is not burned by a validation error', async () => {
		const frank = await join('frank');
		const token = auth.createLink('reset', '', frank.id);
		expect(await auth.redeem(token, '', 'short')).toMatchObject({ field: 'password' });
		expect(await auth.redeem(token, '', 'a brand new password')).toEqual(frank);
	});

	it('works once, and for 24 hours', async () => {
		const gina = await join('gina');
		const used = auth.createLink('reset', '', gina.id);
		await auth.redeem(used, '', 'a brand new password');
		expect(auth.linkFor(used)).toBeUndefined();

		const late = auth.createLink('reset', '', gina.id);
		advance(24 * HOUR + MINUTE);
		expect(auth.linkFor(late)).toBeUndefined();
	});

	it('cancels a user’s older reset links when a new one is made', async () => {
		const [ivan, judy] = [await join('ivan'), await join('judy')];
		const first = auth.createLink('reset', '', ivan.id);
		const others = auth.createLink('reset', '', judy.id);
		const second = auth.createLink('reset', '', ivan.id);
		expect(auth.linkFor(first)).toBeUndefined();
		expect(auth.linkFor(second)).toBeDefined();
		expect(auth.linkFor(others)).toBeDefined();
	});

	it('does not unlock a locked account', async () => {
		const kim = await join('kim');
		lock(kim);
		await auth.redeem(auth.createLink('reset', '', kim.id), '', 'a brand new password');
		expect(await auth.signIn('kim', 'a brand new password', 'k')).toBe('locked');
	});
});

describe('the first administrator', () => {
	it('is created from the admin link and can sign in', async () => {
		const token = auth.adminLink();
		expect(auth.linkFor(token)).toEqual({ kind: 'admin' });
		expect(await auth.redeem(token, 'diman', PASSWORD, 'Europe/Sofia')).toMatchObject({ username: 'diman', isAdmin: true });
		expect(await auth.signIn('diman', PASSWORD, 'x')).toMatchObject({ isAdmin: true });
	});

	it('gets back in after a lockout, as an administrator', async () => {
		const lena = await join('lena');
		lock(lena);
		const token = auth.adminLink('Lena');
		expect(await auth.redeem(token, '', 'a brand new password')).toMatchObject({ username: 'lena', isAdmin: true });
		expect(await auth.signIn('lena', 'a brand new password', 'l')).toMatchObject({ isAdmin: true });
	});

	it('cannot be asked for an unknown username', () => {
		expect(() => auth.adminLink('nobody')).toThrow('There is no user called nobody.');
	});
});
