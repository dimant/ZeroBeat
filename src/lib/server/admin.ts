// The admin page: how much ZeroBeat is used, who uses it, and the links that let people in.
// Read whole and counted here; at this size that keeps every number one short expression.
import { addDays, todayIn } from '../days.ts';
import { parse } from '../settings.ts';
import { tally, type Day } from '../streaks.ts';
import { createLink } from './auth.ts';
import { all, get, run } from './db.ts';

type UserRow = { id: number; username: string; timezone: string; joined_on: string; last_seen_on: string | null; is_admin: number; is_locked: number; settings: string | null };
const iso = () => new Date().toISOString();

export type Person = {
	id: number;
	username: string;
	lastPractised: string | null;
	streak: number;
	lesson: number;
	seconds: number;
	isAdmin: boolean;
	isLocked: boolean;
};

/** Usage over the last seven days, every person, and the open invitations, seen from the admin's `today`. */
export function overview(today: string) {
	const users = all<UserRow>('select id, username, timezone, joined_on, last_seen_on, is_admin, is_locked, settings from users');
	const days = new Map<number, Day[]>();
	for (const d of all<Day & { user_id: number }>('select user_id, day, seconds, goal from practice_days order by day')) {
		if (!days.has(d.user_id)) days.set(d.user_id, []);
		days.get(d.user_id)!.push({ day: d.day, seconds: d.seconds, goal: d.goal });
	}
	const since = addDays(today, -6);
	const people = users
		.map((u): Person => {
			const own = days.get(u.id) ?? [];
			// The streak is theirs: it depends on what day it is where they are.
			const t = tally(own, todayIn(u.timezone));
			return {
				id: u.id,
				username: u.username,
				lastPractised: own.filter((d) => d.seconds > 0).at(-1)?.day ?? null,
				streak: t.streak,
				lesson: parse(u.settings).lesson,
				seconds: t.seconds,
				isAdmin: u.is_admin === 1,
				isLocked: u.is_locked === 1
			};
		})
		.sort((a, b) => (b.lastPractised ?? '').localeCompare(a.lastPractised ?? '') || a.username.localeCompare(b.username));

	const week = [...days.values()].flat().filter((d) => d.day >= since && d.day <= today);
	return {
		usage: {
			people: users.length,
			practised: [...days.values()].filter((own) => own.some((d) => d.day >= since && d.day <= today && d.seconds > 0)).length,
			seconds: week.reduce((sum, d) => sum + d.seconds, 0),
			groups: get<{ n: number }>('select coalesce(sum(groups), 0) as n from copy_rounds where day >= ? and day <= ?', since, today)!.n,
			streaks: people.filter((p) => p.streak >= 7).length
		},
		people,
		invites: all<{ id: number; note: string | null; expires: string }>(
			"select id, note, substr(expires_at, 1, 10) as expires from invites where kind = 'invite' and used_at is null and expires_at > ? order by expires_at desc",
			iso()
		)
	};
}

/** Makes an invite link. The token is returned once and stored only as a hash. */
export const invite = (note: string) => createLink('invite', note);

/** Withdraws an open invite, whose link then stops working. */
export const cancelInvite = (id: number) => run("delete from invites where id = ? and kind = 'invite' and used_at is null", id).changes > 0;

/** Makes a reset link for the user, cancelling any older one. */
export function resetLink(userId: number): { token: string; username: string } | undefined {
	const user = get<{ username: string }>('select username from users where id = ?', userId);
	return user && { token: createLink('reset', '', userId), username: user.username };
}

/** Locks or unlocks an account. A locked one is signed out everywhere. Not for administrators. */
export function setLocked(userId: number, locked: boolean): boolean {
	if (!run('update users set is_locked = ? where id = ? and is_admin = 0', locked ? 1 : 0, userId).changes) return false;
	if (locked) run('delete from sessions where user_id = ?', userId);
	return true;
}

/** Deletes an account and all its data, once its username has been typed. Not for administrators. */
export function deleteUser(userId: number, typed: string): boolean {
	return run('delete from users where id = ? and is_admin = 0 and username = ?', userId, typed.trim()).changes > 0;
}
