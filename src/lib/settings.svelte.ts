// A visitor's settings and the lesson they were on, kept in this browser.
import type { Sound } from './audio/player.ts';
import { course, lesson, type CourseId } from './morse/lessons.ts';

const KEY = 'zerobeat';

/** The Android app's defaults. */
export const DEFAULTS: Sound = { wpm: 15, farnsworth: 5, frequency: 701, groupSize: 5, noise: 0 };
export const LIMITS: Record<keyof Sound, [min: number, max: number]> = {
	wpm: [5, 40],
	farnsworth: [5, 40],
	frequency: [400, 1000],
	groupSize: [1, 10],
	noise: [0, 100]
};

export const settings = $state({ sound: { ...DEFAULTS }, course: 'beginner' as CourseId, lesson: 1 });

/** Reads what this browser kept. Called once the page is in the browser, never on the server. */
export function restore() {
	try {
		const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null');
		if (!kept) return;
		for (const name of Object.keys(DEFAULTS) as (keyof Sound)[]) {
			const value = Number(kept.sound?.[name]);
			const [min, max] = LIMITS[name];
			if (Number.isFinite(value)) settings.sound[name] = Math.min(Math.max(Math.round(value), min), max);
		}
		if (course(kept.course)) settings.course = kept.course;
		if (lesson(kept.lesson)) settings.lesson = kept.lesson;
	} catch {
		// Nothing kept, or storage is off: the defaults stand.
	}
}

export function keep() {
	try {
		localStorage.setItem(KEY, JSON.stringify(settings));
	} catch {
		// Storage is off: the settings last as long as the page.
	}
}
