import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ROUND } from '../copy.ts';
import { PASSWORD, freshDatabase } from './testing.ts';

let auth: typeof import('./auth.ts');
let copy: typeof import('./copy.ts');
let practice: typeof import('./practice.ts');
let db: typeof import('./db.ts');
let ana: number;
let ben: number;
const TODAY = '2027-03-10';
const SPEED = { wpm: 15, farnsworth: 5 };

beforeAll(async () => {
	freshDatabase();
	auth = await import('./auth.ts');
	copy = await import('./copy.ts');
	practice = await import('./practice.ts');
	db = await import('./db.ts');
	const join = async (name: string) => {
		const user = await auth.redeem(auth.createLink('invite'), name, PASSWORD, 'UTC');
		if ('error' in user) throw new Error(user.error);
		return user.id;
	};
	ana = await join('ana');
	ben = await join('ben');
});
beforeEach(() => {
	db.run('delete from copy_rounds');
	db.run('delete from copy_chars');
});

describe('a group of Copy mode', () => {
	it('opens a round and is marked by the server', () => {
		// Lesson 4 is 14rhd25luc.
		const first = copy.answer(ana, TODAY, { ...SPEED, lesson: 4, sent: '1hc2d', typed: '1HK2D' })!;
		expect(first).toMatchObject({ groups: 1, chars: 5, correct: 4 });
		const second = copy.answer(ana, TODAY, { ...SPEED, lesson: 4, id: first.id, sent: 'clu', typed: '' })!;
		expect(second).toEqual({ id: first.id, groups: 2, chars: 8, correct: 4 });
		expect(copy.copyByLesson(ana)).toEqual({ 4: { chars: 8, correct: 4 } });
		expect(copy.copyByChar(ana).find((c) => c.char === 'c')).toEqual({ char: 'c', heard: 2, correct: 0 });
		expect(copy.copyByChar(ana).find((c) => c.char === '1')).toEqual({ char: '1', heard: 1, correct: 1 });
	});
	it('starts a new round when one is full or the lesson changes', () => {
		let id: number | undefined;
		for (let i = 0; i < ROUND; i++) id = copy.answer(ana, TODAY, { ...SPEED, lesson: 1, id, sent: 'tean', typed: 'tean' })!.id;
		const next = copy.answer(ana, TODAY, { ...SPEED, lesson: 1, id, sent: 'tean', typed: 'tean' })!;
		expect(next.id).not.toBe(id);
		expect(next.groups).toBe(1);
		expect(copy.answer(ana, TODAY, { ...SPEED, lesson: 2, id: next.id, sent: 'tean', typed: 'tean' })!.id).not.toBe(next.id);
		expect(db.all('select * from copy_rounds')).toHaveLength(3);
	});
	it('refuses a group that could not have come from the lesson', () => {
		for (const bad of [
			{ lesson: 1, sent: 'xyz', typed: 'xyz' },
			{ lesson: 1, sent: '', typed: '' },
			{ lesson: 1, sent: 'teanteantean', typed: '' },
			{ lesson: 11, sent: 'tean', typed: 'tean' },
			{ lesson: 1, sent: 'tean' },
			{ lesson: 1, sent: 7, typed: 'tean' },
			{}
		]) {
			expect(copy.answer(ana, TODAY, bad), JSON.stringify(bad)).toBeUndefined();
		}
		expect(db.all('select * from copy_rounds')).toHaveLength(0);
	});
	it('cannot add to somebody else’s round or accuracy', () => {
		const mine = copy.answer(ana, TODAY, { ...SPEED, lesson: 1, sent: 'tean', typed: 'tean' })!;
		const theirs = copy.answer(ben, TODAY, { ...SPEED, lesson: 1, id: mine.id, sent: 'tean', typed: 'xxxx' })!;
		expect(theirs.id).not.toBe(mine.id);
		expect(copy.copyByLesson(ana)).toEqual({ 1: { chars: 4, correct: 4 } });
		expect(copy.copyByLesson(ben)).toEqual({ 1: { chars: 4, correct: 0 } });
		expect(copy.copyByChar(ana).every((c) => c.correct === c.heard)).toBe(true);
	});
});

it('time in Copy mode is practice like any other', () => {
	expect(practice.report(ana, TODAY, { course: 'copy', lesson: 3, wpm: 15, farnsworth: 5 })).toMatchObject({ today: 0 });
	expect(practice.report(ana, TODAY, { course: 'copying', lesson: 3 })).toBeUndefined();
});
