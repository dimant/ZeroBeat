// What a learner can set, and what is acceptable. Used in the browser (what it kept) and on
// the server (what a browser sent): neither is trusted.
import type { Sound } from './audio/player.ts';
import { course, lesson, type CourseId } from './morse/lessons.ts';

export type Settings = { sound: Sound; course: CourseId; lesson: number };

/** The Android app's defaults. */
export const DEFAULTS: Sound = { wpm: 15, farnsworth: 5, frequency: 701, groupSize: 5, noise: 0 };
export const LIMITS: Record<keyof Sound, [min: number, max: number]> = {
	wpm: [5, 40],
	farnsworth: [5, 40],
	frequency: [400, 1000],
	groupSize: [1, 10],
	noise: [0, 100]
};
export const GOALS = [5, 10, 15, 20];
export const DEFAULT_GOAL = 10;

export const fresh = (): Settings => ({ sound: { ...DEFAULTS }, course: 'beginner', lesson: 1 });

/** Settings from anything: what is missing or unusable becomes the default, numbers are brought into range. */
export function clean(given: unknown): Settings {
	const settings = fresh();
	if (!given || typeof given !== 'object') return settings;
	const { sound, course: courseId, lesson: number } = given as Record<string, unknown>;
	for (const name of Object.keys(DEFAULTS) as (keyof Sound)[]) {
		const raw = (sound as Record<string, unknown> | null | undefined)?.[name];
		const value = typeof raw === 'number' || (typeof raw === 'string' && raw.trim()) ? Number(raw) : NaN;
		const [min, max] = LIMITS[name];
		if (Number.isFinite(value)) settings.sound[name] = Math.min(Math.max(Math.round(value), min), max);
	}
	if (typeof courseId === 'string' && course(courseId)) settings.course = courseId as CourseId;
	if (typeof number === 'number' && lesson(number)) settings.lesson = number;
	return settings;
}

/** `clean` for text that should be JSON. */
export function parse(text: string | null | undefined): Settings {
	try {
		return clean(JSON.parse(text ?? 'null'));
	} catch {
		return fresh();
	}
}

export const goalOrDefault = (minutes: unknown): number => (GOALS.includes(Number(minutes)) ? Number(minutes) : DEFAULT_GOAL);
