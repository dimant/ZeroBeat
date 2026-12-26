import { describe, expect, it } from 'vitest';
import { DEFAULTS, clean, fresh, goalOrDefault, parse } from './settings.ts';

describe('settings from a browser', () => {
	it('are the Android defaults when nothing usable is given', () => {
		for (const given of [null, undefined, 'x', 7, [], {}, { sound: null }, { sound: 'loud' }]) expect(clean(given)).toEqual(fresh());
		expect(fresh().sound).toEqual({ wpm: 15, farnsworth: 5, frequency: 701, groupSize: 5, noise: 0 });
	});
	it('keep what is in range and bring the rest into range', () => {
		const got = clean({ sound: { wpm: 22, farnsworth: 900, frequency: 12, groupSize: 3.6, noise: '40' }, course: 'advanced', lesson: 7 });
		expect(got).toEqual({ sound: { wpm: 22, farnsworth: 40, frequency: 400, groupSize: 4, noise: 40 }, course: 'advanced', lesson: 7 });
	});
	it('drop what is not a number, a course or a lesson', () => {
		const got = clean({ sound: { wpm: 'fast', noise: null, groupSize: '' , extra: 1 }, course: 'expert', lesson: 11, admin: true });
		expect(got).toEqual(fresh());
		expect(clean({ lesson: '3' }).lesson).toBe(1);
	});
	it('never hand back the defaults object itself', () => {
		clean(null).sound.wpm = 40;
		expect(DEFAULTS.wpm).toBe(15);
	});
	it('survive text that is not JSON', () => {
		expect(parse('{"sound":{"wpm":30}}').sound.wpm).toBe(30);
		for (const text of ['', '{', 'null', null, undefined]) expect(parse(text)).toEqual(fresh());
	});
	it('offer four daily goals', () => {
		expect([5, '15', 20].map(goalOrDefault)).toEqual([5, 15, 20]);
		expect([0, 12, '', null, 'lots'].map(goalOrDefault)).toEqual([10, 10, 10, 10, 10]);
	});
});
