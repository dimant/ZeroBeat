import { describe, expect, it } from 'vitest';
import { mark, missed, missedText, percent, tidy } from './copy.ts';

describe('marking a group', () => {
	it('compares character by character, ignoring case and spaces', () => {
		expect(mark('1hc2d', '1HK2D')).toEqual([true, true, false, true, true]);
		expect(mark('tean', ' t e a n ')).toEqual([true, true, true, true]);
		expect(tidy(' Te\tAN\n')).toBe('tean');
	});
	it('marks what was not typed as wrong, and ignores what was typed beyond the group', () => {
		expect(mark('tean', 'te')).toEqual([true, true, false, false]);
		expect(mark('tean', '')).toEqual([false, false, false, false]);
		expect(mark('te', 'tean')).toEqual([true, true]);
	});
	it('goes by position: a dropped character costs the ones after it', () => {
		expect(mark('tean', 'ean')).toEqual([false, false, false, false]);
	});
	it('knows the punctuation', () => {
		expect(mark('?/36', '?/36')).toEqual([true, true, true, true]);
	});
});

it('works out a percentage, and nothing from nothing', () => {
	expect([percent(26, 30), percent(0, 5), percent(5, 5), percent(0, 0)]).toEqual([87, 0, 100, 0]);
});

it('lists what was missed, most often first', () => {
	const list = missed([{ sent: '1hc2d', typed: '1hk2d' }, { sent: 'clu', typed: 'k' }, { sent: 'tean', typed: 'tean' }]);
	expect(list).toEqual([['c', 2], ['l', 1], ['u', 1]]);
	expect(missedText(list)).toBe('C twice, L, U');
	expect(missedText([['?', 5], ['a', 3]])).toBe('? 5 times, A three times');
	expect(missedText([])).toBe('');
});
