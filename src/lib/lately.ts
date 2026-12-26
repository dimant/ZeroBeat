// Everything ZeroBeat says about a learner's practice. Plain statements of what happened:
// no praise for small things, and nothing about days that were missed. Nothing is stored;
// the notes are worked out from the days practised and the Copy mode rounds.
import { percent } from './copy.ts';
import { addDays, daysBetween } from './days.ts';
import { met, type Day } from './streaks.ts';

export type Note = { day: string; when: string; text: string };
/** Copy mode on one lesson on one day. */
export type Copied = { day: string; lesson: number; title: string; chars: number; correct: number };

/** Streak lengths worth a line. */
export const MILESTONES = [3, 7, 10, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365];
/** A day's Copy mode on a lesson is spoken of from this many characters on. */
export const ENOUGH = 20;
/** The mark a lesson is said to have passed. */
export const PASSED = 90;

const WORDS: Record<number, string> = { 3: 'Three', 7: 'Seven', 10: 'Ten' };
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A day as the notes name it: Today, Yesterday, Saturday, 18 December. */
export function when(day: string, today: string): string {
	const ago = daysBetween(day, today);
	if (ago === 0) return 'Today';
	if (ago === 1) return 'Yesterday';
	const date = new Date(`${day}T00:00:00Z`);
	if (ago === -1) return 'tomorrow';
	return ago > 1 && ago < 7 ? WEEKDAYS[date.getUTCDay()] : `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

const minutes = (n: number) => `${n} ${n === 1 ? 'minute' : 'minutes'}`;

/** Today against the goal, once there is a minute to speak of. */
export function todayNote(d: Day | undefined): string | undefined {
	if (!d || d.seconds < 60) return undefined;
	const done = Math.floor(d.seconds / 60);
	return met(d) ? `${minutes(done)}. Today’s goal is reached.` : `${minutes(done)}. ${d.goal - done} more to reach today’s goal.`;
}

/** "Ten days in a row." on the day a streak reached a length worth a line. */
export function streakNotes(days: Day[]): { day: string; text: string }[] {
	const reached = days.filter(met).map((d) => d.day).sort();
	const notes: { day: string; text: string }[] = [];
	let run = 0;
	reached.forEach((day, i) => {
		run = i > 0 && daysBetween(reached[i - 1], day) === 1 ? run + 1 : 1;
		if (MILESTONES.includes(run)) notes.push({ day, text: `${WORDS[run] ?? run} days in a row.` });
	});
	return notes;
}

/**
 * Copy mode, per lesson and day: the day's accuracy, with the time before if it went up, and
 * the day a lesson first passed the mark.
 */
export function copyNotes(copied: Copied[]): { day: string; text: string }[] {
	const notes: { day: string; text: string }[] = [];
	const before = new Map<number, number>();
	const passed = new Set<number>();
	for (const c of [...copied].sort((a, b) => a.day.localeCompare(b.day) || a.lesson - b.lesson)) {
		if (c.chars < ENOUGH) continue;
		const now = percent(c.correct, c.chars);
		const last = before.get(c.lesson);
		notes.push({ day: c.day, text: `Copy mode on ${c.title}: ${now}%${last !== undefined && now > last ? `, up from ${last}%` : ''}.` });
		if (now >= PASSED && !passed.has(c.lesson)) {
			passed.add(c.lesson);
			notes.push({ day: c.day, text: `${c.title} passed ${PASSED}% in Copy mode.` });
		}
		before.set(c.lesson, now);
	}
	return notes;
}

/** The notes, newest first. */
export function lately(days: Day[], copied: Copied[], today: string, most = 8): Note[] {
	const now = todayNote(days.find((d) => d.day === today));
	const all = [...(now ? [{ day: today, text: now }] : []), ...streakNotes(days), ...copyNotes(copied)].filter((n) => n.day <= today);
	// Newest first; within a day, in the order above turned round, so the day's goal comes first.
	return all
		.map((n, i) => ({ ...n, i }))
		.sort((a, b) => b.day.localeCompare(a.day) || a.i - b.i)
		.slice(0, most)
		.map(({ day, text }) => ({ day, when: when(day, today), text }));
}

/**
 * What is said when a lesson is stopped. `seconds` is the stretch just heard, `todaySeconds`
 * the day including it; nothing for under a minute.
 */
export function afterListening(title: string, seconds: number, tracked?: { todaySeconds: number; goal: number; streak: number }): string | undefined {
	if (seconds < 60) return undefined;
	const heard = `${minutes(Math.floor(seconds / 60))} of ${title}.`;
	if (!tracked) return `${heard} Not recorded: you are not signed in.`;
	const target = tracked.goal * 60;
	if (tracked.todaySeconds < target) return `${heard} ${Math.max(1, tracked.goal - Math.floor(tracked.todaySeconds / 60))} more to reach today’s goal.`;
	if (tracked.todaySeconds - seconds >= target) return `${heard} ${minutes(Math.floor(tracked.todaySeconds / 60))} today.`;
	return `${heard} That is today’s goal${tracked.streak > 1 ? `, and ${tracked.streak} days in a row` : ''}.`;
}

export type CharScore = { char: string; heard: number; correct: number };
/** 0 not yet copied, 1 under 70%, 2 from 70%, 3 from 85%, 4 from 95%. */
export function level(c: CharScore | undefined): 0 | 1 | 2 | 3 | 4 {
	if (!c || !c.heard) return 0;
	const p = (c.correct / c.heard) * 100;
	return p >= 95 ? 4 : p >= 85 ? 3 : p >= 70 ? 2 : 1;
}

/** "C is missed most: 3 of 10 copied." once a character has been sent ten times and is under 85%. */
export function weakest(chars: CharScore[]): string | undefined {
	const worst = chars.filter((c) => c.heard >= 10 && c.correct / c.heard < 0.85).sort((a, b) => a.correct / a.heard - b.correct / b.heard || b.heard - a.heard)[0];
	return worst && `${worst.char.toUpperCase()} is missed most: ${worst.correct} of ${worst.heard} copied.`;
}

export type CalendarDay = { day: string; state: 'done' | 'part' | 'none' | 'ahead' };
/** Five weeks, Monday to Sunday, ending with the week `today` is in. */
export function calendar(days: Day[], today: string): CalendarDay[] {
	const byDay = new Map(days.map((d) => [d.day, d]));
	const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7) - 28);
	return Array.from({ length: 35 }, (_, i) => {
		const day = addDays(monday, i);
		const d = byDay.get(day);
		return { day, state: day > today ? 'ahead' : d && met(d) ? 'done' : d && d.seconds >= 60 ? 'part' : 'none' };
	});
}

/** "The last five weeks: 12 days met the goal, 2 had some practice." Days without practice are not counted out. */
export function calendarText(cal: CalendarDay[]): string {
	const count = (state: string) => cal.filter((c) => c.state === state).length;
	const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
	return `The last five weeks: ${days(count('done'))} met the goal, ${days(count('part'))} had some practice.`;
}
