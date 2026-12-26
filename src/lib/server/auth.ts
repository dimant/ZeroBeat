// Accounts, sessions and one-time links. Passwords are stored as scrypt hashes;
// session cookies and links hold a random token of which only the SHA-256 is stored.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { timezoneOrDefault, todayIn } from '../days.ts';
import { atomic, get, run } from './db.ts';

export const COOKIE = 'session';
const SESSION_DAYS = 30;
const INVITE_DAYS = 7;
const RESET_HOURS = 24;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 200;

export type User = { id: number; username: string; isAdmin: boolean; timezone: string };
export type LinkKind = 'invite' | 'reset' | 'admin';

const sha = (token: string) => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');
const iso = (ms = Date.now()) => new Date(ms).toISOString();
export const keyOf = (username: string) => username.trim().toLowerCase();

// ---- passwords ----

const N = 2 ** 15;
const derive = (password: string, salt: Buffer, n: number) =>
	new Promise<Buffer>((resolve, reject) =>
		scrypt(password, salt, 32, { N: n, r: 8, p: 1, maxmem: 256 * n * 8 }, (err, key) => (err ? reject(err) : resolve(key)))
	);

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const key = await derive(password, salt, N);
	return `scrypt$${N}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
	const [scheme, n, salt, key] = (stored ?? '').split('$');
	if (scheme !== 'scrypt') {
		// Spend the same time on an unknown user as on a wrong password.
		await derive(password, Buffer.alloc(16), N);
		return false;
	}
	const expected = Buffer.from(key, 'base64');
	const actual = await derive(password, Buffer.from(salt, 'base64'), Number(n));
	return timingSafeEqual(actual, expected);
}

export const USERNAME_RULE = '2 to 30 letters, digits, dots, dashes or underscores';

export type FieldError = { field: 'username' | 'password' | 'form'; error: string };

export function checkUsername(username: string): FieldError | null {
	return /^[A-Za-z0-9._-]{2,30}$/.test(username)
		? null
		: { field: 'username', error: `That username is not allowed: use ${USERNAME_RULE}.` };
}

export function checkPassword(password: string): FieldError | null {
	if (password.length < MIN_PASSWORD) {
		return { field: 'password', error: `The password is too short: use at least ${MIN_PASSWORD} characters.` };
	}
	if (password.length > MAX_PASSWORD) {
		return { field: 'password', error: `The password is too long: use at most ${MAX_PASSWORD} characters.` };
	}
	return null;
}

// ---- too many attempts ----
// Kept in memory: a restart forgets them, which is fine at this size.

const FAILURES = new Map<string, number[]>();
export const WINDOW = 15 * 60_000;
export const PER_USERNAME = 8;
export const PER_ADDRESS = 30;

function recent(key: string): number[] {
	const list = (FAILURES.get(key) ?? []).filter((t) => t > Date.now() - WINDOW);
	if (list.length) FAILURES.set(key, list);
	else FAILURES.delete(key);
	return list;
}

/** Whether this name or this address has failed too often in the last 15 minutes. */
export function blocked(username: string, address: string): boolean {
	return recent(`u:${keyOf(username)}`).length >= PER_USERNAME || recent(`a:${address}`).length >= PER_ADDRESS;
}

function failed(username: string, address: string) {
	for (const key of [`u:${keyOf(username)}`, `a:${address}`]) FAILURES.set(key, [...recent(key), Date.now()]);
}

// ---- signing in and out ----

type UserRow = {
	id: number;
	username: string;
	password_hash: string;
	timezone: string;
	is_admin: number;
	is_locked: number;
};
const toUser = (r: UserRow): User => ({ id: r.id, username: r.username, isAdmin: r.is_admin === 1, timezone: r.timezone });
const byName = (username: string) => get<UserRow>('select * from users where username_key = ?', keyOf(username));

/**
 * The user for a name and password, or nothing. Counts the failure; a success clears the
 * count for that name. `locked` is only told to somebody who knows the password.
 */
export async function signIn(username: string, password: string, address: string): Promise<User | 'locked' | undefined> {
	const row = byName(username);
	const ok = password.length <= MAX_PASSWORD && (await verifyPassword(password, row?.password_hash ?? null));
	if (!row || !ok) {
		failed(username, address);
		return undefined;
	}
	if (row.is_locked) return 'locked';
	FAILURES.delete(`u:${keyOf(username)}`);
	return toUser(row);
}

export type SessionCookie = { token: string; expires: Date };

/** Starts a session and returns the token for the cookie. */
export function startSession(userId: number): SessionCookie {
	const token = newToken();
	const expires = Date.now() + SESSION_DAYS * DAY;
	run('insert into sessions (token_hash, user_id, created_at, expires_at) values (?, ?, ?, ?)', sha(token), userId, iso(), iso(expires));
	run('delete from sessions where expires_at < ?', iso());
	return { token, expires: new Date(expires) };
}

/**
 * Who a session cookie belongs to. A session lasts 30 days from the last visit: when it is
 * pushed out, at most once a day, `renewed` is the cookie's new expiry.
 */
export function userFor(token: string | undefined): { user: User; renewed?: Date } | undefined {
	if (!token) return undefined;
	const row = get<UserRow & { expires_at: string }>(
		`select u.*, s.expires_at from sessions s join users u on u.id = s.user_id
		 where s.token_hash = ? and s.expires_at > ? and u.is_locked = 0`,
		sha(token),
		iso()
	);
	if (!row) return undefined;
	const user = toUser(row);
	if (Date.parse(row.expires_at) - Date.now() >= (SESSION_DAYS - 1) * DAY) return { user };
	const expires = Date.now() + SESSION_DAYS * DAY;
	run('update sessions set expires_at = ? where token_hash = ?', iso(expires), sha(token));
	return { user, renewed: new Date(expires) };
}

export function endSession(token: string | undefined) {
	if (token) run('delete from sessions where token_hash = ?', sha(token));
}

/** Signs a user out everywhere, except in the browser holding `keepToken`. */
export function endSessions(userId: number, keepToken?: string) {
	run('delete from sessions where user_id = ? and token_hash != ?', userId, keepToken ? sha(keepToken) : '');
}

// ---- one-time links ----

/**
 * Creates a one-time link and returns its token, which cannot be shown again: a link for a new
 * account, for a new administrator, or (with `userId`) for a new password. A new reset link
 * cancels the user's older ones.
 */
export function createLink(kind: LinkKind, note = '', userId?: number): string {
	if ((kind === 'reset') !== (userId !== undefined)) throw new Error('A reset link, and only a reset link, names a user.');
	if (userId !== undefined) run("delete from invites where kind = 'reset' and user_id = ? and used_at is null", userId);
	const token = newToken();
	run(
		'insert into invites (kind, token_hash, note, user_id, created_at, expires_at) values (?, ?, ?, ?, ?, ?)',
		kind,
		sha(token),
		note.trim().slice(0, 80) || null,
		userId ?? null,
		iso(),
		iso(Date.now() + (kind === 'invite' ? INVITE_DAYS * DAY : RESET_HOURS * HOUR))
	);
	return token;
}

/** The address of a link, built from the public base URL. */
export const linkUrl = (token: string) => `${(process.env.ZEROBEAT_URL ?? 'http://localhost:5173').replace(/\/$/, '')}/join/${token}`;

type LinkRow = { id: number; kind: LinkKind; user_id: number | null };
const openLink = (token: string) =>
	get<LinkRow>('select id, kind, user_id from invites where token_hash = ? and used_at is null and expires_at > ?', sha(token), iso());

/** What an unused, unexpired link is for; for a reset, whose password it sets. */
export function linkFor(token: string): { kind: LinkKind; username?: string; userId?: number } | undefined {
	const row = openLink(token);
	if (!row) return undefined;
	if (row.kind !== 'reset') return { kind: row.kind };
	const target = get<UserRow>('select * from users where id = ?', row.user_id);
	return target && { kind: 'reset', username: target.username, userId: target.id };
}

export const LINK_GONE = 'This link has been used or has expired. Ask for a new one.';

/**
 * Uses the link: creates the account, or sets the password and signs the user out everywhere.
 * A mistake in the fields does not use it up. Returns the user, or what is wrong.
 */
export async function redeem(token: string, username: string, password: string, timezone?: string | null): Promise<User | FieldError> {
	const link = linkFor(token);
	if (!link) return { field: 'form', error: LINK_GONE };
	const wrong = (link.kind === 'reset' ? null : checkUsername(username)) ?? checkPassword(password);
	if (wrong) return wrong;
	const hash = await hashPassword(password);

	try {
		return atomic(() => {
			// Checked again inside the transaction: two people cannot use one link.
			const used = run('update invites set used_at = ? where token_hash = ? and used_at is null', iso(), sha(token));
			if (used.changes !== 1) throw { field: 'form', error: LINK_GONE } satisfies FieldError;

			if (link.kind === 'reset') {
				run('update users set password_hash = ? where id = ?', hash, link.userId!);
				run('delete from sessions where user_id = ?', link.userId!);
				return toUser(get<UserRow>('select * from users where id = ?', link.userId!)!);
			}
			if (byName(username)) throw { field: 'username', error: 'That username is taken.' } satisfies FieldError;
			const zone = timezoneOrDefault(timezone);
			const id = run(
				'insert into users (username, username_key, password_hash, timezone, joined_on, is_admin) values (?, ?, ?, ?, ?, ?)',
				username,
				keyOf(username),
				hash,
				zone,
				todayIn(zone),
				link.kind === 'admin' ? 1 : 0
			).lastInsertRowid;
			return toUser(get<UserRow>('select * from users where id = ?', id)!);
		});
	} catch (problem) {
		if (problem && typeof problem === 'object' && 'field' in problem) return problem as FieldError;
		throw problem;
	}
}

/**
 * For `pnpm admin-link`. Without a username: a link that creates an administrator.
 * With one: makes that user an administrator, unlocks them and returns a link that sets their
 * password, for getting back in after a lockout.
 */
export function adminLink(username?: string): string {
	if (!username) return createLink('admin', 'admin-link');
	const user = byName(username);
	if (!user) throw new Error(`There is no user called ${username}.`);
	run('update users set is_admin = 1, is_locked = 0 where id = ?', user.id);
	return createLink('reset', 'admin-link', user.id);
}

export const isLocked = (userId: number) => get<UserRow>('select * from users where id = ?', userId)?.is_locked === 1;

/**
 * Records that the user opened the app on this date, theirs. It writes at most once a day: on
 * every later request that day no row matches.
 */
export const markSeen = (userId: number, today: string) =>
	run('update users set last_seen_on = ? where id = ? and (last_seen_on is null or last_seen_on <> ?)', today, userId, today);
