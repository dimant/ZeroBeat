// The admin page: how much ZeroBeat is used and who uses it. Who may sign in, and as what, is
// decided at the sign-in service and not here.
// Read whole and counted here; at this size that keeps every number one short expression.
import { addDays, todayIn } from '../days.ts';
import { parse } from '../settings.ts';
import { tally, type Day } from '../streaks.ts';
import { all, get, run } from './db.ts';

type UserRow = { id: number; sub: string | null; username: string; timezone: string; joined_on: string; last_seen_on: string | null; is_admin: number; settings: string | null };

export type Person = {
	id: number;
	username: string;
	lastPractised: string | null;
	streak: number;
	lesson: number;
	seconds: number;
	isAdmin: boolean;
	/** From before people signed in with the diman.dev account, and not tied to one yet. */
	unlinked: boolean;
};

/** Usage over the last seven days and every person, seen from the admin's `today`. */
export function overview(today: string) {
	const users = all<UserRow>('select id, sub, username, timezone, joined_on, last_seen_on, is_admin, settings from users');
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
				unlinked: u.sub === null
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
		people
	};
}

/**
 * Deletes what the app keeps for a person, once their username has been typed. Not for
 * administrators. It does not keep them out: that is done at the sign-in service.
 */
export function deleteUser(userId: number, typed: string): boolean {
	return run('delete from users where id = ? and is_admin = 0 and username = ?', userId, typed.trim()).changes > 0;
}
