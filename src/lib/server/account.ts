// What an account keeps: the sound settings, the lesson the learner was on,
// and the daily goal. Every query names the user id.
import { isTimezone, todayIn } from '../days.ts';
import { clean, goalOrDefault, parse, type Settings } from '../settings.ts';
import { all, get, run } from './db.ts';

export function settingsOf(userId: number): Settings {
	return parse(get<{ settings: string | null }>('select settings from users where id = ?', userId)?.settings);
}

/** Whether the account has settings of its own yet. A new one has none until the first are saved. */
export const hasSettings = (userId: number): boolean => get<{ n: number }>('select count(*) as n from users where id = ? and settings is not null', userId)!.n === 1;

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
	// The first time, the day they joined is a day there too.
	run('update users set joined_on = ? where id = ? and zone_given = 0', todayIn(timezone), userId);
	run('update users set timezone = ?, zone_given = 1 where id = ?', timezone, userId);
	return true;
}

export const timezones = (): string[] => ['UTC', ...Intl.supportedValuesOf('timeZone').filter((zone) => zone !== 'UTC')];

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

/**
 * Deletes everything the app keeps for the person, at once: the row, the practice, the Copy
 * mode results. Their diman.dev account is not touched; it is not kept here.
 */
export const deleteAccount = (userId: number) => run('delete from users where id = ?', userId).changes > 0;
