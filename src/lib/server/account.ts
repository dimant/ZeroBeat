// What an account keeps besides its login: the sound settings, the lesson the learner was on,
// and the daily goal. Every query names the user id.
import { isTimezone } from '../days.ts';
import { clean, goalOrDefault, parse, type Settings } from '../settings.ts';
import { checkPassword, endSessions, hashPassword, verifyPassword } from './auth.ts';
import { all, get, run } from './db.ts';

export function settingsOf(userId: number): Settings {
	return parse(get<{ settings: string | null }>('select settings from users where id = ?', userId)?.settings);
}

/** Saves what a browser sent, after bringing it into range. Returns what was saved. */
export function saveSettings(userId: number, given: unknown): Settings {
	const settings = clean(given);
	run('update users set settings = ? where id = ?', JSON.stringify(settings), userId);
	return settings;
}

export const goalOf = (userId: number): number => goalOrDefault(get<{ daily_goal: number }>('select daily_goal from users where id = ?', userId)?.daily_goal);

/** Sets the daily goal. It holds from `today` on: days already over keep the goal they had. */
export function setGoal(userId: number, minutes: unknown, today?: string): number {
	const goal = goalOrDefault(minutes);
	run('update users set daily_goal = ? where id = ?', goal, userId);
	if (today) run('update practice_days set goal = ? where user_id = ? and day = ?', goal, userId, today);
	return goal;
}

/** Sets where the learner's day rolls over. False for a timezone nobody knows. */
export function setTimezone(userId: number, timezone: unknown): boolean {
	if (typeof timezone !== 'string' || !isTimezone(timezone)) return false;
	run('update users set timezone = ? where id = ?', timezone, userId);
	return true;
}

export const timezones = (): string[] => ['UTC', ...Intl.supportedValuesOf('timeZone').filter((zone) => zone !== 'UTC')];

export type AccountError = { field: 'current' | 'password' | 'confirm' | 'delete'; error: string };

const hashOf = (userId: number) => get<{ password_hash: string }>('select password_hash from users where id = ?', userId)?.password_hash ?? null;

/**
 * Changes the password. The user's other sessions end; the one named by `keepToken`, the browser
 * that made the change, stays signed in.
 */
export async function changePassword(userId: number, current: string, password: string, confirm: string, keepToken?: string): Promise<AccountError | null> {
	if (!(await verifyPassword(current, hashOf(userId)))) return { field: 'current', error: 'That is not your current password.' };
	const wrong = checkPassword(password);
	if (wrong) return { field: 'password', error: wrong.error };
	if (password !== confirm) return { field: 'confirm', error: 'The two new passwords do not match.' };
	run('update users set password_hash = ? where id = ?', await hashPassword(password), userId);
	endSessions(userId, keepToken);
	return null;
}

/** Everything the account holds, for the download. */
export function exportData(userId: number) {
	const user = get<{ username: string; timezone: string; joined_on: string; daily_goal: number; settings: string | null }>(
		'select username, timezone, joined_on, daily_goal, settings from users where id = ?',
		userId
	)!;
	return {
		account: { username: user.username, timezone: user.timezone, joined: user.joined_on, dailyGoalMinutes: user.daily_goal, settings: parse(user.settings) },
		days: all('select day, seconds, goal as goalMinutes from practice_days where user_id = ? order by day', userId),
		practice: all('select day, course, lesson, wpm, farnsworth, started_at as startedAt, seconds from practice_sessions where user_id = ? order by id', userId),
		copyRounds: all('select day, lesson, wpm, farnsworth, started_at as startedAt, groups, chars, correct from copy_rounds where user_id = ? order by id', userId),
		characters: all('select char, heard, correct from copy_chars where user_id = ? order by char', userId)
	};
}

/** Deletes the account and everything it owns, at once. Needs the password. */
export async function deleteAccount(userId: number, password: string): Promise<AccountError | null> {
	if (!(await verifyPassword(password, hashOf(userId)))) return { field: 'delete', error: 'That is not your password. Nothing was deleted.' };
	run('delete from users where id = ?', userId); // practice, rounds, sessions and links go with it
	return null;
}
