// What is playing, for every page: the lesson goes on while the visitor moves around the app.
import { play } from './audio/player.ts';
import { lesson, type CourseId } from './morse/lessons.ts';
import { keep, settings } from './settings.svelte.ts';

export const player = $state({ playing: false, seconds: 0 });

let stop: (() => void) | undefined;
let clock: ReturnType<typeof setInterval> | undefined;

export function halt() {
	stop?.();
	stop = undefined;
	clearInterval(clock);
	player.playing = false;
}

/** Starts a lesson, replacing whatever was playing. Call it from a tap or key press. */
export function start(courseId: CourseId, number: number) {
	const chosen = lesson(number);
	if (!chosen) return;
	halt();
	settings.course = courseId;
	settings.lesson = number;
	keep();
	stop = play(courseId, chosen.chars, () => settings.sound);
	const began = Date.now();
	player.seconds = 0;
	player.playing = true;
	clock = setInterval(() => (player.seconds = Math.floor((Date.now() - began) / 1000)), 500);
}

/** Stops this lesson if it is the one playing, otherwise starts it. */
export function toggle(courseId: CourseId, number: number) {
	if (player.playing && settings.course === courseId && settings.lesson === number) halt();
	else start(courseId, number);
}

export const isPlaying = (courseId: CourseId, number: number) => player.playing && settings.course === courseId && settings.lesson === number;

/** 134 → "2:14". */
export const clockTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
