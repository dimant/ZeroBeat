import { describe, expect, it } from 'vitest';
import { CODE, SPOKEN } from './code.ts';
import { group, intro, steps, type Step } from './courses.ts';
import { LESSONS } from './lessons.ts';
import { keying, units } from './timing.ts';

const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('the characters', () => {
	it('are 40, each with code and a spoken name', () => {
		expect(Object.keys(CODE)).toHaveLength(40);
		expect(Object.keys(SPOKEN).sort()).toEqual(Object.keys(CODE).sort());
	});
	it('are all taught by the ten lessons, except the period and comma', () => {
		const taught = new Set(LESSONS.flatMap((l) => [...l.chars]));
		expect(Object.keys(CODE).filter((c) => !taught.has(c)).sort()).toEqual([',', '.']);
		for (const l of LESSONS) for (const c of l.chars) expect(CODE[c], c).toBeDefined();
	});
});

describe('timing', () => {
	it('makes PARIS and its word space 50 units, so 20 wpm is a 60 ms dit', () => {
		const { unit } = units({ wpm: 20, farnsworth: 20 });
		near(unit, 0.06);
		near(keying('paris ', CODE, { wpm: 20, farnsworth: 20 }).duration, 50 * unit);
	});
	it('sends PARIS once in 60 / farnsworth seconds when the spacing is stretched', () => {
		for (const [wpm, farnsworth] of [[15, 5], [20, 10], [18, 13]]) {
			near(keying('paris ', CODE, { wpm, farnsworth }).duration, 60 / farnsworth);
		}
	});
	it('keeps the characters at full speed under Farnsworth spacing', () => {
		const { tones } = keying('a', CODE, { wpm: 15, farnsworth: 5 });
		near(tones[0].duration, 0.08);
		near(tones[1].start, 0.16);
		near(tones[1].duration, 0.24);
	});
	it('puts 1 unit inside a character, 3 between characters and 7 between words', () => {
		const speed = { wpm: 12, farnsworth: 12 }; // unit 0.1 s
		const { tones, duration } = keying('et e', CODE, speed);
		expect(tones.map((t) => +t.start.toFixed(3))).toEqual([0, 0.4, 1.4]);
		near(duration, 1.4 + 0.1 + 0.3);
		near(keying('i', CODE, speed).tones[1].start, 0.2);
	});
	it('ignores what it cannot send and never lets a gap exceed a word gap', () => {
		const speed = { wpm: 12, farnsworth: 12 };
		near(keying('e   e', CODE, speed).tones[1].start, 0.8);
		expect(keying('é!', CODE, speed)).toEqual({ tones: [], duration: 0 });
		near(keying('  e', CODE, speed).tones[0].start, 0);
	});
	it('treats a Farnsworth speed above the character speed as no stretching', () => {
		expect(units({ wpm: 15, farnsworth: 25 })).toEqual(units({ wpm: 15, farnsworth: 15 }));
	});
});

describe('courses', () => {
	const take = (course: Parameters<typeof steps>[0], n: number, size = 5): Step[] => {
		const all = steps(course, 'tean', () => size, () => 0.3); // 0.3 always draws "e"
		return Array.from({ length: n }, () => all.next().value);
	};
	it('draws groups from the lesson only', () => {
		for (let i = 0; i < 50; i++) expect(group('tean', 5)).toMatch(/^[tean]{5}$/);
		expect(intro('tean')).toBe('t e a n ');
	});
	it('Beginner repeats one symbol and then names it', () => {
		expect(take('beginner', 2, 3)).toEqual([{ kind: 'morse', text: 'eee ' }, { kind: 'voice', chars: 'e', after: 0.4 }]);
	});
	it('Intermediate introduces the lesson, then plays and spells each group', () => {
		expect(take('intermediate', 4)).toEqual([
			{ kind: 'morse', text: 't e a n ' },
			{ kind: 'voice', chars: 'tean', after: 0.5 },
			{ kind: 'morse', text: 'eeeee ' },
			{ kind: 'voice', chars: 'eeeee', after: 0.25 }
		]);
	});
	it('Advanced is morse only', () => {
		expect(take('advanced', 3).map((s) => s.kind)).toEqual(['morse', 'morse', 'morse']);
	});
	it('Sending Practice leaves time to key each group back', () => {
		expect(take('sending', 2)).toEqual([{ kind: 'morse', text: 'eeeee ' }, { kind: 'pause', factor: 1.5 }]);
	});
	it('reads the group size before every group', () => {
		let size = 2;
		const all = steps('advanced', 'tean', () => size, () => 0);
		all.next();
		expect(all.next().value).toEqual({ kind: 'morse', text: 'tt ' });
		size = 4;
		expect(all.next().value).toEqual({ kind: 'morse', text: 'tttt ' });
	});
});
