// What an account keeps besides its login: the sound settings, the lesson the learner was on,
// and the daily goal. Every query names the user id.
import { isTimezone } from '../days.ts';
import { clean, goalOrDefault, parse, type Settings } from '../settings.ts';
import { get, run } from './db.ts';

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
