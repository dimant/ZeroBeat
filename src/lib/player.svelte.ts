// What is playing, for every page: the lesson goes on while the learner moves around the app.
// For somebody signed in it also tells the server, so the minutes count.
import { invalidateAll } from '$app/navigation';
import { audioTime, play, retune } from './audio/player.ts';
import { lesson, type CourseId } from './morse/lessons.ts';
import { keep, settings } from './settings.svelte.ts';

/** `today` is the seconds practised today as the server last said, or null before it has. */
/** The lesson that was stopped last, and how long it had played. */
export type Stopped = { course: string; lesson: number; seconds: number };

export const player = $state<{ playing: boolean; seconds: number; today: number | null; stopped: Stopped | null }>({ playing: false, seconds: 0, today: null, stopped: null });

const REPORT_EVERY = 15_000;

let stop: (() => void) | undefined;
let clock: ReturnType<typeof setInterval> | undefined;
let beat: ReturnType<typeof setInterval> | undefined;
let began = 0;

// ---- telling the server ----

let tracked = false;
let session: number | undefined;
let mark = 0; // the audio clock at the last report
let owed = 0; // seconds not yet credited: the fraction of the last report, or a report that failed
let queue: Promise<void> = Promise.resolve();
let what: { course: string; lesson: number } = { course: 'beginner', lesson: 1 };
let copying = false;

/** A lesson is timed by the sound that was played; Copy mode, where the learner types in silence, by the clock. */
const now = () => (copying ? performance.now() / 1000 : audioTime());

/** Whether somebody is signed in: only then is practice recorded. */
export function track(on: boolean) {
	tracked = on;
}

/** Reports the sound played since the last report. `last` closes the stretch of practice. */
function tell(opening: boolean, last = false, most = Infinity) {
	if (!tracked) return;
	const at = now();
	// Whole seconds are reported; the fraction waits for the next report, so nothing is lost.
	const heard = opening ? owed : Math.min(Math.max(0, at - mark), most) + owed;
	const seconds = opening ? 0 : Math.floor(heard);
	mark = at;
	owed = heard - seconds;
	const { course, lesson: number } = what;
	const { sound } = settings;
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
	else if (copying) tell(false, false, MOST_PER_GROUP);
}

// Copy mode counts toward the day too. Time spent thinking over one group counts up to a limit.
const MOST_PER_GROUP = 90;

export function copyBegin(number: number) {
	halt();
	copyEnd();
	what = { course: 'copy', lesson: number };
	copying = true;
	tell(true);
}

/** After each group. */
export function copyBeat() {
	if (copying && now() - mark >= 10) tell(false, false, MOST_PER_GROUP);
}

export function copyEnd() {
	if (!copying) return;
	tell(false, true, MOST_PER_GROUP);
	copying = false;
}

// ---- playing ----

export function halt() {
	if (player.playing) {
		tell(false, true);
		player.stopped = { ...what, seconds: Math.round((Date.now() - began) / 1000) };
	}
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
	copyEnd();
	what = { course: courseId, lesson: number };
	settings.course = courseId;
	settings.lesson = number;
	keep();
	stop = play(courseId, chosen.chars, () => settings.sound, { title: `${chosen.number} · ${chosen.title}` }, halt);
	began = Date.now();
	player.seconds = 0;
	player.stopped = null;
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

/** For Settings: a changed speed, tone or noise is heard at once. */
export function retuned() {
	if (player.playing) retune();
}
