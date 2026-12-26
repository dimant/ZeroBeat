// What is playing, for every page: the lesson goes on while the learner moves around the app.
// For somebody signed in it also tells the server, so the minutes count.
import { invalidateAll } from '$app/navigation';
import { audioTime, play } from './audio/player.ts';
import { lesson, type CourseId } from './morse/lessons.ts';
import { keep, settings } from './settings.svelte.ts';

/** `today` is the seconds practised today as the server last said, or null before it has. */
export const player = $state<{ playing: boolean; seconds: number; today: number | null }>({ playing: false, seconds: 0, today: null });

const REPORT_EVERY = 15_000;

let stop: (() => void) | undefined;
let clock: ReturnType<typeof setInterval> | undefined;
let beat: ReturnType<typeof setInterval> | undefined;

// ---- telling the server ----

let tracked = false;
let session: number | undefined;
let mark = 0; // the audio clock at the last report
let owed = 0; // seconds a failed report could not deliver
let queue: Promise<void> = Promise.resolve();

/** Whether somebody is signed in: only then is practice recorded. */
export function track(on: boolean) {
	tracked = on;
}

/** Reports the sound played since the last report. `last` closes the stretch of practice. */
function tell(opening: boolean, last = false) {
	if (!tracked) return;
	const at = audioTime();
	const seconds = opening ? 0 : Math.max(0, at - mark) + owed;
	mark = at;
	owed = 0;
	const { course, lesson: number, sound } = settings;
	// One at a time and in order: the id a report goes under comes from the one before.
	queue = queue.then(async () => {
		try {
			const response = await fetch('/practice', {
				method: 'POST',
				keepalive: true,
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id: opening ? undefined : session, course, lesson: number, wpm: sound.wpm, farnsworth: sound.farnsworth, seconds })
			});
			if (!response.ok) throw new Error(String(response.status));
			const answer: { id: number; today: number } = await response.json();
			session = last ? undefined : answer.id;
			player.today = answer.today;
			// The streak, the week and the minutes per lesson come from the server.
			if (last) await invalidateAll();
		} catch {
			// Offline or signed out: the seconds go with the next report, which the server caps.
			if (!last) owed += seconds;
		}
	});
}

/** For when the page is hidden or closed: the phone may not give it another chance. */
export function flush() {
	if (player.playing) tell(false);
}

// ---- playing ----

export function halt() {
	if (player.playing) tell(false, true);
	stop?.();
	stop = undefined;
	clearInterval(clock);
	clearInterval(beat);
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
	tell(true);
	beat = setInterval(() => tell(false), REPORT_EVERY);
}

/** Stops this lesson if it is the one playing, otherwise starts it. */
export function toggle(courseId: CourseId, number: number) {
	if (player.playing && settings.course === courseId && settings.lesson === number) halt();
	else start(courseId, number);
}

export const isPlaying = (courseId: CourseId, number: number) => player.playing && settings.course === courseId && settings.lesson === number;

/** 134 → "2:14". */
export const clockTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
