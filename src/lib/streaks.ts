// Streaks and totals, worked out from the days a learner practised. Nothing here is stored:
// a day row holds the seconds practised and the goal that was in force, and the rest follows.
import { addDays, daysBetween } from './days.ts';

/** One calendar day of one learner: seconds practised and the goal, in minutes, on that day. */
export type Day = { day: string; seconds: number; goal: number };

/** A day counts toward the streak when the goal of that day was reached. */
export const met = (d: Day): boolean => d.seconds >= d.goal * 60;

export type Tally = { streak: number; longest: number; practised: number; seconds: number };

/**
 * The streak as of `today`. A day that is not over does not break it: until today's goal is
 * reached the streak is the one that ended yesterday. A missed day sets it back to zero; the
 * longest streak, the days practised and the total never go down.
 */
export function tally(days: Day[], today: string): Tally {
	const reached = days.filter(met).map((d) => d.day).sort();
	const has = new Set(reached);

	let longest = 0;
	let run = 0;
	reached.forEach((day, i) => {
		run = i > 0 && daysBetween(reached[i - 1], day) === 1 ? run + 1 : 1;
		longest = Math.max(longest, run);
	});

	let streak = 0;
	for (let day = has.has(today) ? today : addDays(today, -1); has.has(day); day = addDays(day, -1)) streak++;

	return { streak, longest, practised: days.filter((d) => d.seconds > 0).length, seconds: days.reduce((sum, d) => sum + d.seconds, 0) };
}

export type WeekDay = { day: string; label: string; minutes: number; state: 'done' | 'part' | 'none' | 'ahead'; today: boolean };
const LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Monday to Sunday of the week `today` is in. */
export function week(days: Day[], today: string): WeekDay[] {
	const byDay = new Map(days.map((d) => [d.day, d]));
	const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
	return LABELS.map((label, i) => {
		const day = addDays(monday, i);
		const d = byDay.get(day);
		const state = day > today ? 'ahead' : d && met(d) ? 'done' : d && d.seconds >= 60 ? 'part' : 'none';
		return { day, label, minutes: Math.floor((d?.seconds ?? 0) / 60), state, today: day === today };
	});
}

/** 4210 seconds → "1 h 10 min"; under an hour, "42 min". `short` leaves the last unit off: "1 h 10". */
export function duration(seconds: number, short = false): string {
	const minutes = Math.floor(seconds / 60);
	return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}${short ? '' : ' min'}`;
}
