// Turns a course's steps into sound with the Web Audio API. Browser only.
//
// Sound is scheduled a few seconds ahead on the audio clock, so that a busy or backgrounded
// page (whose timers run late) does not make the code stutter.
import { CODE, SPOKEN } from '../morse/code.ts';
import { steps } from '../morse/courses.ts';
import type { CourseId } from '../morse/lessons.ts';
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

const AHEAD = 3; // seconds of sound kept scheduled
const TICK = 250; // ms between top-ups
const RAMP = 0.005; // seconds for a tone to rise and fall; without it every dit clicks
const TONE = 0.5;
const VOICE = 0.9;
const BETWEEN_CLIPS = 0.1;

let context: AudioContext | undefined;

/** Seconds of sound the device has actually put out. It stands still while the browser holds the audio back. */
export const audioTime = (): number => context?.currentTime ?? 0;
const clips = new Map<string, Promise<AudioBuffer>>();

function clip(ac: AudioContext, char: string): Promise<AudioBuffer> {
	let loading = clips.get(char);
	if (!loading) {
		loading = fetch(`/voice/${SPOKEN[char]}.mp3`)
			.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`voice clip ${r.status}`))))
			.then((bytes) => ac.decodeAudioData(bytes));
		loading.catch(() => clips.delete(char)); // tried again next time
		clips.set(char, loading);
	}
	return loading;
}

function whiteNoise(ac: AudioContext): AudioBufferSourceNode {
	const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
	const samples = buffer.getChannelData(0);
	for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
	const source = ac.createBufferSource();
	source.buffer = buffer;
	source.loop = true;
	return source;
}

/** Schedules `text` as morse from `start` on the audio clock. Returns how long it lasts. */
function key(ac: AudioContext, out: AudioNode, text: string, s: Sound, start: number): number {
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

/**
 * Plays `text` once, for Copy mode, with the noise floor under it. `done` settles when the last
 * tone has sounded or `stop` was called. Must first be called from a tap or key press.
 */
export function once(text: string, s: Sound): { done: Promise<void>; stop: () => void } {
	const ac = (context ??= new AudioContext());
	void ac.resume();
	const bus = ac.createGain();
	bus.connect(ac.destination);
	const share = Math.min(Math.max(s.noise, 0), 100) / 100;
	const hiss = ac.createGain();
	hiss.gain.value = share * 0.35;
	hiss.connect(bus);
	const noise = whiteNoise(ac);
	noise.connect(hiss);
	noise.start();

	// The silence after the last character belongs to the timing, not to the wait.
	const duration = key(ac, bus, text.trimEnd(), s, ac.currentTime + 0.25);
	let finish!: () => void;
	const done = new Promise<void>((resolve) => (finish = resolve));
	let over = false;
	const stop = () => {
		if (over) return;
		over = true;
		clearTimeout(timer);
		bus.gain.setTargetAtTime(0, ac.currentTime, 0.01);
		setTimeout(() => {
			noise.stop();
			bus.disconnect();
		}, 150);
		finish();
	};
	const timer = setTimeout(stop, (0.25 + duration) * 1000 + 50);
	return { done, stop };
}

/**
 * Plays a course over a lesson's characters until the returned function is called. Must be
 * called from a tap or key press: browsers only let sound start from one. `sound` is read
 * before every step, so changed settings are heard within a few seconds.
 */
export function play(course: CourseId, chars: string, sound: () => Sound): () => void {
	const ac = (context ??= new AudioContext());
	void ac.resume();

	const bus = ac.createGain();
	bus.connect(ac.destination);
	const hiss = ac.createGain();
	hiss.gain.value = 0;
	hiss.connect(bus);
	const noise = whiteNoise(ac);
	noise.connect(hiss);
	noise.start();

	const all = steps(course, chars, () => sound().groupSize);
	let stopped = false;
	let busy = false;
	let cursor = ac.currentTime + 0.15;
	let lastMorse = 0;
	/** Never schedules into the past: after a slow clip download or a sleeping tab, carry on from now. */
	const now = () => (cursor = Math.max(cursor, ac.currentTime + 0.05));

	async function fill() {
		if (busy) return;
		busy = true;
		try {
			while (!stopped && cursor < ac.currentTime + AHEAD) {
				const s = sound();
				const share = Math.min(Math.max(s.noise, 0), 100) / 100;
				hiss.gain.setTargetAtTime(share * 0.35, ac.currentTime, 0.05);
				const step = all.next().value;

				if (step.kind === 'morse') {
					const start = now();
					const duration = key(ac, bus, step.text, s, start);
					cursor = start + duration;
					lastMorse = duration;
				} else if (step.kind === 'voice') {
					for (const char of step.chars) {
						let buffer: AudioBuffer;
						try {
							buffer = await clip(ac, char);
						} catch {
							continue; // a clip that will not load is skipped, the lesson goes on
						}
						if (stopped) return;
						const source = ac.createBufferSource();
						source.buffer = buffer;
						const level = ac.createGain();
						level.gain.value = VOICE;
						source.connect(level).connect(bus);
						const start = now();
						source.start(start);
						cursor = start + buffer.duration + BETWEEN_CLIPS;
					}
					cursor += step.after;
				} else {
					cursor = now() + lastMorse * step.factor;
				}
			}
		} finally {
			busy = false;
		}
	}

	const timer = setInterval(fill, TICK);
	void fill();

	return () => {
		if (stopped) return;
		stopped = true;
		clearInterval(timer);
		// Faded, not cut, so that stopping does not click either.
		bus.gain.setTargetAtTime(0, ac.currentTime, 0.01);
		setTimeout(() => {
			noise.stop();
			bus.disconnect();
		}, 150);
	};
}
