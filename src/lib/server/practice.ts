// Practice as the server knows it. A browser says how long it has been playing; the server
// decides how much of that to believe. Every query names the user id.
import { course, lesson } from '../morse/lessons.ts';
import { LIMITS } from '../settings.ts';
import { tally, week, type Day, type Tally, type WeekDay } from '../streaks.ts';
import { goalOf } from './account.ts';
import { all, atomic, get, run } from './db.ts';

/** Time in Copy mode is kept beside the four courses under this name. */
export const COPY = 'copy';
/** A report can be late (a sleeping phone), but one report never credits more than this. */
export const MOST_PER_REPORT = 600;
/** Seconds allowed on top of the time that passed, for a slow network. */
const SLACK = 3;

type SessionRow = { id: number; day: string; course: string; lesson: number; last_at: string };
export type Report = { id?: unknown; course?: unknown; lesson?: unknown; wpm?: unknown; farnsworth?: unknown; seconds?: unknown };

const within = (value: unknown, [min, max]: [number, number], otherwise: number) =>
	typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(Math.round(value), min), max) : otherwise;

const secondsOn = (userId: number, day: string) =>
	get<{ seconds: number }>('select seconds from practice_days where user_id = ? and day = ?', userId, day)?.seconds ?? 0;

/**
 * Takes a browser's report. Without an `id` it opens a stretch of practice and credits nothing.
 * With one it credits the seconds claimed, but never more than the time since the last report.
 * Returns the id to report under next and the seconds practised today, or nothing if the
 * report names no lesson.
 */
export function report(userId: number, today: string, given: Report): { id: number; today: number } | undefined {
	if (typeof given.course !== 'string' || !(course(given.course) || given.course === COPY) || typeof given.lesson !== 'number' || !lesson(given.lesson)) return undefined;
	const now = new Date();
	const claimed = typeof given.seconds === 'number' && given.seconds > 0 ? given.seconds : 0;

	return atomic(() => {
		const open = typeof given.id === 'number' ? get<SessionRow>('select * from practice_sessions where id = ? and user_id = ?', given.id, userId) : undefined;
		if (open) {
			const passed = (now.getTime() - Date.parse(open.last_at)) / 1000;
			const credit = Math.floor(Math.max(0, Math.min(claimed, passed + SLACK, MOST_PER_REPORT)));
			run('update practice_sessions set seconds = seconds + ?, last_at = ? where id = ? and user_id = ?', credit, now.toISOString(), open.id, userId);
			if (credit > 0) {
				// The day the stretch began on: at most one report's worth crosses midnight.
				run(
					`insert into practice_days (user_id, day, seconds, goal) values (?, ?, ?, ?)
					 on conflict (user_id, day) do update set seconds = seconds + excluded.seconds`,
					userId,
					open.day,
					credit,
					goalOf(userId)
				);
			}
			if (open.day === today && open.course === given.course && open.lesson === given.lesson) return { id: open.id, today: secondsOn(userId, today) };
		}
		const id = Number(
			run(
				'insert into practice_sessions (user_id, day, course, lesson, wpm, farnsworth, started_at, last_at) values (?, ?, ?, ?, ?, ?, ?, ?)',
				userId,
				today,
				given.course as string,
				given.lesson as number,
				within(given.wpm, LIMITS.wpm, 0),
				within(given.farnsworth, LIMITS.farnsworth, 0),
				now.toISOString(),
				now.toISOString()
			).lastInsertRowid
		);
		return { id, today: secondsOn(userId, today) };
	});
}

const daysOf = (userId: number) => all<Day>('select day, seconds, goal from practice_days where user_id = ? order by day', userId);

export type Summary = Tally & { today: number; goal: number; week: WeekDay[] };

/** What the Practice page shows: today against the goal, the streak, and the week. */
export function summary(userId: number, today: string): Summary {
	const days = daysOf(userId);
	return { ...tally(days, today), today: days.find((d) => d.day === today)?.seconds ?? 0, goal: goalOf(userId), week: week(days, today) };
}

/** Seconds spent on each lesson of a course, by lesson number. */
export function lessonSeconds(userId: number, courseId: string): Record<number, number> {
	const rows = all<{ lesson: number; seconds: number }>(
		'select lesson, sum(seconds) as seconds from practice_sessions where user_id = ? and course = ? group by lesson',
		userId,
		courseId
	);
	return Object.fromEntries(rows.map((r) => [r.lesson, r.seconds]));
}
