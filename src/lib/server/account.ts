// What an account keeps besides its login: the sound settings, the lesson the learner was on,
// and the daily goal. Every query names the user id.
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

export function setGoal(userId: number, minutes: unknown): number {
	const goal = goalOrDefault(minutes);
	run('update users set daily_goal = ? where id = ?', goal, userId);
	return goal;
}
