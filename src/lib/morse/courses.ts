// What a course plays, step by step, for as long as it is listened to. Nothing here makes
// sound: the player turns steps into audio.
import type { CourseId } from './lessons.ts';

export type Step =
	| { kind: 'morse'; text: string }
	/** The characters named aloud one after the other, then `after` seconds of silence. */
	| { kind: 'voice'; chars: string; after: number }
	/** Silence, `factor` times as long as the morse step before it. */
	| { kind: 'pause'; factor: number };

export type Random = () => number;

/** `size` characters of the lesson, each drawn at random. */
export function group(chars: string, size: number, random: Random = Math.random): string {
	let text = '';
	for (let i = 0; i < size; i++) text += chars[Math.floor(random() * chars.length)];
	return text;
}

/** Every character of the lesson once, as words of one character. */
export const intro = (chars: string): string => [...chars].join(' ') + ' ';

/**
 * The steps of a course for one lesson's characters, without end. `size` is read before each
 * group, so a changed setting takes effect at the next one.
 */
export function* steps(course: CourseId, chars: string, size: () => number, random: Random = Math.random): Generator<Step, never> {
	if (course === 'beginner') {
		// One symbol repeated, then named.
		for (;;) {
			const char = group(chars, 1, random);
			yield { kind: 'morse', text: char.repeat(size()) + ' ' };
			yield { kind: 'voice', chars: char, after: 0.4 };
		}
	}
	if (course === 'sending') {
		// A group, then time to key it back.
		for (;;) {
			yield { kind: 'morse', text: group(chars, size(), random) + ' ' };
			yield { kind: 'pause', factor: 1.5 };
		}
	}
	// Intermediate and Advanced open with the lesson's characters in order.
	yield { kind: 'morse', text: intro(chars) };
	if (course === 'intermediate') yield { kind: 'voice', chars, after: 0.5 };
	for (;;) {
		const text = group(chars, size(), random);
		yield { kind: 'morse', text: text + ' ' };
		if (course === 'intermediate') yield { kind: 'voice', chars: text, after: 0.25 };
	}
}
