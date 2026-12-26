// Turns a course's steps into sound. Browser only.
//
// A lesson is not played live. A minute at a time is rendered into an ordinary sound file in
// memory and played through a media element, the way a podcast is. A phone keeps a media
// element playing with its screen locked and its ringer silenced; it suspends live Web Audio.
import { cover, voice } from '../assets.ts';
import { CODE, SPOKEN } from '../morse/code.ts';
import { steps, type Step } from '../morse/courses.ts';
import { COURSES, type CourseId } from '../morse/lessons.ts';
import { keying } from '../morse/timing.ts';

export type Sound = {
	wpm: number;
	/** Overall speed; the gaps between characters are stretched to reach it. */
	farnsworth: number;
	/** Hertz. */
	frequency: number;
	groupSize: number;
	/** 0 to 100. */
	noise: number;
};

const RATE = 22050; // samples a second: enough for a tone under 1000 Hz and a voice
const CHUNK = 60; // seconds rendered at a time, ending between two steps
const READY = 2; // chunks kept rendered ahead: a locked phone may be slow to make more
const RAMP = 0.005; // seconds for a tone to rise and fall; without it every dit clicks
const TONE = 0.5;
const VOICE = 0.9;
const BETWEEN_CLIPS = 0.1;

// ---- rendering ----

const clips = new Map<string, Promise<AudioBuffer>>();

/** A voice clip, decoded at the rate everything is rendered at. */
function clip(char: string): Promise<AudioBuffer> {
	let loading = clips.get(char);
	if (!loading) {
		loading = fetch(voice(SPOKEN[char]))
			.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`voice clip ${r.status}`))))
			.then((bytes) => new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes));
		loading.catch(() => clips.delete(char)); // tried again next time
		clips.set(char, loading);
	}
	return loading;
}

type Planned = { at: number; text: string } | { at: number; buffer: AudioBuffer };

/** Schedules `text` as morse from `start`. Returns how long it lasts. */
function key(ac: BaseAudioContext, out: AudioNode, text: string, s: Sound, start: number): number {
	const { tones, duration } = keying(text, CODE, s);
	const share = Math.min(Math.max(s.noise, 0), 100) / 100;
	const tone = ac.createOscillator();
	tone.frequency.value = s.frequency;
	const gate = ac.createGain();
	gate.gain.value = 0;
	tone.connect(gate).connect(out);
	const level = TONE * (1 - share);
	for (const t of tones) {
		const ramp = Math.min(RAMP, t.duration / 3);
		const on = start + t.start;
		const off = on + t.duration;
		gate.gain.setValueAtTime(0, on);
		gate.gain.linearRampToValueAtTime(level, on + ramp);
		gate.gain.setValueAtTime(level, off - ramp);
		gate.gain.linearRampToValueAtTime(0, off);
	}
	tone.start(start);
	tone.stop(start + duration);
	return duration;
}

/** Renders what was planned, over a noise floor, into a sound file. */
async function render(planned: Planned[], seconds: number, s: Sound): Promise<{ url: string; seconds: number }> {
	const ac = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);
	const share = Math.min(Math.max(s.noise, 0), 100) / 100;
	if (share > 0) {
		const buffer = ac.createBuffer(1, RATE * 2, RATE);
		const samples = buffer.getChannelData(0);
		for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
		const noise = ac.createBufferSource();
		noise.buffer = buffer;
		noise.loop = true;
		const hiss = ac.createGain();
		hiss.gain.value = share * 0.35;
		noise.connect(hiss).connect(ac.destination);
		noise.start();
	}
	for (const p of planned) {
		if ('text' in p) key(ac, ac.destination, p.text, s, p.at);
		else {
			const source = ac.createBufferSource();
			source.buffer = p.buffer;
			const level = ac.createGain();
			level.gain.value = VOICE;
			source.connect(level).connect(ac.destination);
			source.start(p.at);
		}
	}
	const samples = (await ac.startRendering()).getChannelData(0);
	return { url: URL.createObjectURL(wav(samples)), seconds: samples.length / RATE };
}

/** Samples as a 16-bit mono WAV file. */
function wav(samples: Float32Array): Blob {
	const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
	const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
	text(0, 'RIFF');
	view.setUint32(4, 36 + samples.length * 2, true);
	text(8, 'WAVEfmt ');
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true); // PCM
	view.setUint16(22, 1, true); // mono
	view.setUint32(24, RATE, true);
	view.setUint32(28, RATE * 2, true);
	view.setUint16(32, 2, true);
	view.setUint16(34, 16, true);
	text(36, 'data');
	view.setUint32(40, samples.length * 2, true);
	for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
	return new Blob([view], { type: 'audio/wav' });
}

/** The next minute or so of a course, rendered. It ends between two steps, so chunks join in silence. */
async function chunk(all: Generator<Step, never>, s: Sound): Promise<{ url: string; seconds: number }> {
	const planned: Planned[] = [];
	let cursor = 0.1;
	let lastMorse = 0;
	while (cursor < CHUNK) {
		const step = all.next().value;
		if (step.kind === 'morse') {
			lastMorse = keying(step.text, CODE, s).duration;
			planned.push({ at: cursor, text: step.text });
			cursor += lastMorse;
		} else if (step.kind === 'voice') {
			for (const char of step.chars) {
				try {
					const buffer = await clip(char);
					planned.push({ at: cursor, buffer });
					cursor += buffer.duration + BETWEEN_CLIPS;
				} catch {
					// A clip that will not load is skipped; the lesson goes on.
				}
			}
			cursor += step.after;
		} else {
			cursor += lastMorse * step.factor;
		}
	}
	return render(planned, cursor, s);
}

// ---- playing ----

let silence: string | undefined;
/** A moment of silence: playing it inside a tap is what lets an element play later without one. */
const quiet = () => (silence ??= URL.createObjectURL(wav(new Float32Array(RATE / 10))));

let lessonPlayer: HTMLAudioElement | undefined;
let groupPlayer: HTMLAudioElement | undefined;

let finished = 0; // seconds in chunks that have played to their end
let live = false; // whether the lesson element holds a chunk, not the silence

/** Seconds of lesson sound the device has actually played. It stands still while playback is held back. */
export const audioTime = (): number => finished + (live && lessonPlayer ? lessonPlayer.currentTime : 0);

let retuner: (() => void) | undefined;
/** Makes changed settings heard at once: what was rendered with the old ones is thrown away. */
export const retune = () => retuner?.();

/**
 * Plays a course over a lesson's characters until the returned function is called. Must be
 * called from a tap or key press: browsers only let sound start from one. `sound` is read for
 * every chunk. `interrupted` is called when the phone stops the sound itself: a call coming
 * in, headphones pulled out, or pause on the lock screen.
 */
export function play(course: CourseId, chars: string, sound: () => Sound, about: { title: string } = { title: '' }, interrupted?: () => void): () => void {
	const el = (lessonPlayer ??= new Audio());
	let all = steps(course, chars, () => sound().groupSize);
	let ready: { url: string; seconds: number }[] = [];
	let current: { url: string; seconds: number } | undefined;
	let stopped = false;
	let filling = false;
	let starved = true; // nothing is playing: the first chunk starts as soon as it is rendered
	let swapping = false;
	let version = 0;

	live = false;
	el.src = quiet();
	void el.play().catch(() => {});

	function next() {
		const coming = ready.shift();
		if (!coming) {
			starved = true;
			void fill();
			return;
		}
		starved = false;
		if (current) {
			finished += live ? current.seconds : 0;
			URL.revokeObjectURL(current.url);
		}
		current = coming;
		swapping = true;
		live = true;
		el.src = coming.url;
		void el.play().catch(() => {});
		void fill();
	}

	async function fill() {
		if (filling) return;
		filling = true;
		try {
			while (!stopped && ready.length < READY) {
				const mine = version;
				const made = await chunk(all, sound());
				if (stopped || mine !== version) URL.revokeObjectURL(made.url);
				else ready.push(made);
			}
		} finally {
			filling = false;
		}
		if (!stopped && starved && ready.length) next();
	}

	el.onended = () => {
		if (!stopped && live) next();
	};
	el.onplaying = () => (swapping = false);
	el.onpause = () => {
		// Not ours: reaching the end and changing the file are not a pause by the listener.
		if (!stopped && live && !swapping && !el.ended) interrupted?.();
	};

	retuner = () => {
		if (stopped) return;
		version++;
		for (const r of ready) URL.revokeObjectURL(r.url);
		ready = [];
		all = steps(course, chars, () => sound().groupSize);
		// What has been heard of this chunk counts; the rest of it is dropped.
		if (current && live) {
			finished += el.currentTime;
			URL.revokeObjectURL(current.url);
			current = undefined;
			live = false;
			swapping = true;
			el.src = quiet();
			void el.play().catch(() => {});
		}
		starved = true;
		void fill();
	};

	if ('mediaSession' in navigator) {
		const at = COURSES.find((c) => c.id === course)!;
		navigator.mediaSession.metadata = new MediaMetadata({
			title: about.title,
			artist: at.title,
			album: 'ZeroBeat',
			// Square and JPEG: what every phone's lock screen can show sharply.
			artwork: [{ src: cover(at.photo), sizes: '512x512', type: 'image/jpeg' }]
		});
		navigator.mediaSession.setActionHandler('pause', () => interrupted?.());
		navigator.mediaSession.setActionHandler('stop', () => interrupted?.());
		for (const action of ['play', 'seekbackward', 'seekforward', 'previoustrack', 'nexttrack'] as const) navigator.mediaSession.setActionHandler(action, null);
	}
	void fill();

	return () => {
		if (stopped) return;
		stopped = true;
		retuner = undefined;
		if (current && live) finished += el.currentTime;
		live = false;
		el.pause();
		for (const r of [...ready, ...(current ? [current] : [])]) URL.revokeObjectURL(r.url);
		if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
	};
}

/**
 * Plays `text` once, for Copy mode, with the noise floor under it. `done` settles when it has
 * sounded or `stop` was called. Must first be called from a tap or key press.
 */
export function once(text: string, s: Sound): { done: Promise<void>; stop: () => void } {
	const el = (groupPlayer ??= new Audio());
	// Inside the tap, before anything is awaited.
	el.src = quiet();
	void el.play().catch(() => {});

	let finish!: () => void;
	const done = new Promise<void>((resolve) => (finish = resolve));
	let over = false;
	let url: string | undefined;
	const stop = () => {
		if (over) return;
		over = true;
		if (url) {
			el.pause();
			URL.revokeObjectURL(url);
		}
		finish();
	};

	// The silence after the last character belongs to the timing, not to the wait.
	const sent = text.trimEnd();
	void render([{ at: 0.25, text: sent }], 0.25 + keying(sent, CODE, s).duration + 0.05, s).then((made) => {
		if (over) return URL.revokeObjectURL(made.url);
		url = made.url;
		el.onended = stop;
		el.src = made.url;
		void el.play().catch(stop);
	}, stop);
	return { done, stop };
}
