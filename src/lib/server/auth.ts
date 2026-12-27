// Who is signed in. People sign in with their diman.dev account, at the sign-in service
// (`sso.ts`); nothing about passwords or sessions is kept here. What is kept is a row for each
// person who has signed in, which their practice and settings hang on. The row is found by
// `sub`, the sign-in service's own name for the person, which never changes.
import type { Identity } from '@dimant/oauth-client';
import { todayIn } from '../days.ts';
import { atomic, get, run } from './db.ts';

export type User = { id: number; username: string; isAdmin: boolean; timezone: string; /** False until their browser has said where they are. */ zoneGiven: boolean };

/** The role at the sign-in service that opens the admin page here. */
export const ADMIN_ROLE = 'admin';

export const keyOf = (username: string) => username.trim().toLowerCase();

type UserRow = { id: number; sub: string | null; username: string; timezone: string; is_admin: number; zone_given: number };
const toUser = (r: UserRow): User => ({ id: r.id, username: r.username, isAdmin: r.is_admin === 1, timezone: r.timezone, zoneGiven: r.zone_given === 1 });
const bySub = (sub: string) => get<UserRow>('select id, sub, username, timezone, is_admin, zone_given from users where sub = ?', sub);

/** A name nobody here has yet: the person's own, or that with a number after it. */
function freeName(username: string, exceptId = 0): string {
	for (let n = 1; ; n++) {
		const name = n === 1 ? username : `${username}-${n}`;
		if (!get('select 1 from users where username_key = ? and id != ?', keyOf(name), exceptId)) return name;
	}
}

/**
 * The row of the person who signed in, made on their first visit. Their name and whether they
 * are an administrator are the sign-in service's to say, and are brought up to date here.
 */
export function userFor(identity: Pick<Identity, 'sub' | 'username' | 'roles'>): User {
	const isAdmin = identity.roles.includes(ADMIN_ROLE) ? 1 : 0;
	const found = bySub(identity.sub);
	if (found) {
		if (found.is_admin !== isAdmin || keyOf(found.username) !== keyOf(identity.username)) {
			const username = keyOf(found.username) === keyOf(identity.username) ? found.username : freeName(identity.username, found.id);
			run('update users set is_admin = ?, username = ?, username_key = ? where id = ?', isAdmin, username, keyOf(username), found.id);
			return toUser(bySub(identity.sub)!);
		}
		return toUser(found);
	}
	return atomic(() => {
		// Two first requests at once make one row: the second finds it.
		const again = bySub(identity.sub);
		if (again) return toUser(again);
		const username = freeName(identity.username);
		// The day starts in UTC for a moment: the first page they open sends their browser's timezone.
		run('insert into users (sub, username, username_key, timezone, joined_on, is_admin, zone_given) values (?, ?, ?, ?, ?, ?, 0)', identity.sub, username, keyOf(username), 'UTC', todayIn('UTC'), isAdmin);
		return toUser(bySub(identity.sub)!);
	});
}

/**
 * Ties an account from before, which signed in here with a password, to a person at the
 * sign-in service: from then on that person finds its practice. For `pnpm link-account`.
 */
export function linkAccount(username: string, sub: string): 'linked' | 'no such account' | 'linked already' | 'that person has an account here' {
	const row = get<{ id: number; sub: string | null }>('select id, sub from users where username_key = ?', keyOf(username));
	if (!row) return 'no such account';
	if (row.sub) return 'linked already';
	if (bySub(sub)) return 'that person has an account here';
	run('update users set sub = ? where id = ? and sub is null', sub, row.id);
	return 'linked';
}

/**
 * Records that the user opened the app on this date, theirs. It writes at most once a day: on
 * every later request that day no row matches.
 */
export const markSeen = (userId: number, today: string) =>
	run('update users set last_seen_on = ? where id = ? and (last_seen_on is null or last_seen_on <> ?)', today, userId, today);
