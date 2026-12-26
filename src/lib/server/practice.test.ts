import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY, HOUR, PASSWORD, START, advance, freshDatabase } from './testing.ts';

let auth: typeof import('./auth.ts');
let account: typeof import('./account.ts');
let practice: typeof import('./practice.ts');
let db: typeof import('./db.ts');
let ana: number;
let ben: number;

const SECOND = 1000;
const LESSON = { course: 'intermediate', lesson: 4, wpm: 15, farnsworth: 5 };
const TODAY = '2027-03-10';

beforeAll(async () => {
	freshDatabase();
	auth = await import('./auth.ts');
	account = await import('./account.ts');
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
	vi.setSystemTime(START);
	db.run('delete from practice_sessions');
	db.run('delete from practice_days');
});

/** Listens for so many seconds, reporting every 15 as the browser does. Returns the last answer. */
function listen(userId: number, seconds: number, today = TODAY, lesson = LESSON) {
	let answer = practice.report(userId, today, { ...lesson })!;
	for (let left = seconds; left > 0; left -= 15) {
		const step = Math.min(15, left);
		advance(step * SECOND);
		answer = practice.report(userId, today, { ...lesson, id: answer.id, seconds: step })!;
	}
	return answer;
}

describe('a report from the browser', () => {
	it('opens a stretch of practice and credits nothing for it', () => {
		const opened = practice.report(ana, TODAY, { ...LESSON, seconds: 500 })!;
		expect(opened.today).toBe(0);
		expect(practice.summary(ana, TODAY)).toMatchObject({ today: 0, practised: 0 });
	});
	it('credits ten minutes of listening as ten minutes', () => {
		expect(listen(ana, 600).today).toBe(600);
		expect(practice.summary(ana, TODAY)).toMatchObject({ today: 600, streak: 1, longest: 1, practised: 1, seconds: 600, goal: 10 });
		expect(db.all('select * from practice_sessions')).toHaveLength(1);
	});
	it('never credits more than the time that passed', () => {
		const { id } = practice.report(ana, TODAY, { ...LESSON })!;
		advance(10 * SECOND);
		expect(practice.report(ana, TODAY, { ...LESSON, id, seconds: 5000 })!.today).toBe(13);
		// Asking again at once gets the slack and no more.
		expect(practice.report(ana, TODAY, { ...LESSON, id, seconds: 5000 })!.today).toBe(16);
	});
	it('credits a late report from a sleeping phone, up to a limit', () => {
		const { id } = practice.report(ana, TODAY, { ...LESSON })!;
		advance(4 * 60 * SECOND);
		expect(practice.report(ana, TODAY, { ...LESSON, id, seconds: 240 })!.today).toBe(240);
		advance(2 * HOUR);
		expect(practice.report(ana, TODAY, { ...LESSON, id, seconds: 7200 })!.today).toBe(240 + practice.MOST_PER_REPORT);
	});
	it('credits only what was heard when less sound came out than time passed', () => {
		const { id } = practice.report(ana, TODAY, { ...LESSON })!;
		advance(60 * SECOND);
		expect(practice.report(ana, TODAY, { ...LESSON, id, seconds: 20.9 })!.today).toBe(20);
	});
	it('ignores rubbish', () => {
		const { id } = practice.report(ana, TODAY, { ...LESSON })!;
		advance(30 * SECOND);
		for (const seconds of [-50, NaN, Infinity, '30', null, undefined, {}]) {
			practice.report(ana, TODAY, { ...LESSON, id, seconds });
			advance(1);
		}
		// Infinity is a number above zero: it is cut down to the time that passed.
		expect(practice.summary(ana, TODAY).today).toBeLessThanOrEqual(34);
		for (const bad of [{}, { course: 'expert', lesson: 1 }, { course: 'beginner', lesson: 11 }, { course: 'beginner', lesson: '1' }]) {
			expect(practice.report(ana, TODAY, bad)).toBeUndefined();
		}
	});
	it('cannot add to somebody else’s practice', () => {
		const { id } = practice.report(ana, TODAY, { ...LESSON })!;
		advance(60 * SECOND);
		const answer = practice.report(ben, TODAY, { ...LESSON, id, seconds: 60 })!;
		expect(answer.id).not.toBe(id);
		expect(answer.today).toBe(0);
		expect(practice.summary(ana, TODAY).today).toBe(0);
		expect(practice.summary(ben, TODAY).today).toBe(0);
		expect(practice.lessonSeconds(ben, 'intermediate')).toEqual({ 4: 0 });
	});
	it('starts a new stretch for another lesson, after crediting the old one', () => {
		const first = practice.report(ana, TODAY, { ...LESSON })!;
		advance(30 * SECOND);
		const second = practice.report(ana, TODAY, { ...LESSON, lesson: 5, id: first.id, seconds: 30 })!;
		expect(second.id).not.toBe(first.id);
		expect(second.today).toBe(30);
		expect(practice.lessonSeconds(ana, 'intermediate')).toEqual({ 4: 30, 5: 0 });
	});
});

describe('days', () => {
	it('extend the streak when the goal is reached again the next day', () => {
		listen(ana, 600);
		advance(DAY);
		expect(practice.summary(ana, '2027-03-11')).toMatchObject({ today: 0, streak: 1 });
		listen(ana, 600, '2027-03-11');
		expect(practice.summary(ana, '2027-03-11')).toMatchObject({ today: 600, streak: 2, longest: 2, practised: 2, seconds: 1200 });
	});
	it('reset the streak after a missed day and keep the totals', () => {
		listen(ana, 600);
		advance(2 * DAY);
		expect(practice.summary(ana, '2027-03-12')).toMatchObject({ streak: 0, longest: 1, practised: 1, seconds: 600 });
	});
	it('do not count a day that fell short', () => {
		listen(ana, 599);
		expect(practice.summary(ana, TODAY)).toMatchObject({ today: 599, streak: 0, practised: 1 });
	});
	it('put practice that runs past midnight on a new day after one report', () => {
		const first = practice.report(ana, TODAY, { ...LESSON })!;
		advance(15 * SECOND);
		const next = practice.report(ana, '2027-03-11', { ...LESSON, id: first.id, seconds: 15 })!;
		expect(next.id).not.toBe(first.id);
		expect(next.today).toBe(0);
		expect(practice.summary(ana, '2027-03-11').week.find((d) => d.day === TODAY)).toMatchObject({ minutes: 0, state: 'none' });
		expect(practice.summary(ana, TODAY).today).toBe(15);
	});
	it('keep the goal a day was practised under', () => {
		account.setGoal(ana, 5, TODAY);
		listen(ana, 300);
		expect(practice.summary(ana, TODAY).streak).toBe(1);
		advance(DAY);
		account.setGoal(ana, 20, '2027-03-11');
		listen(ana, 300, '2027-03-11');
		expect(practice.summary(ana, '2027-03-11')).toMatchObject({ streak: 1, goal: 20, today: 300 });
		// Lowering it today counts today's minutes against the new goal.
		account.setGoal(ana, 5, '2027-03-11');
		expect(practice.summary(ana, '2027-03-11').streak).toBe(2);
		account.setGoal(ana, 10);
	});
	it('sum the time per lesson of a course', () => {
		listen(ana, 120);
		listen(ana, 90, TODAY, { ...LESSON, lesson: 7 });
		listen(ana, 60, TODAY, { ...LESSON, course: 'advanced' });
		expect(practice.lessonSeconds(ana, 'intermediate')).toEqual({ 4: 120, 7: 90 });
		expect(practice.lessonSeconds(ana, 'advanced')).toEqual({ 4: 60 });
		expect(practice.lessonSeconds(ben, 'intermediate')).toEqual({});
	});
});

describe('the timezone', () => {
	it('is changed only to one that exists', () => {
		expect(account.setTimezone(ana, 'Pacific/Auckland')).toBe(true);
		expect(account.setTimezone(ana, 'Mars/Olympus')).toBe(false);
		expect(account.setTimezone(ana, 7)).toBe(false);
		expect(db.get<{ timezone: string }>('select timezone from users where id = ?', ana)!.timezone).toBe('Pacific/Auckland');
		account.setTimezone(ana, 'UTC');
	});
});

describe('progress', () => {
	it('gathers the weeks, the characters and the notes of one learner', async () => {
		const copy = await import('./copy.ts');
		listen(ana, 600);
		let id: number | undefined;
		for (let i = 0; i < 5; i++) id = copy.answer(ana, TODAY, { id, lesson: 1, wpm: 15, farnsworth: 5, sent: 'tean', typed: 'teax' })!.id;

		const got = practice.progress(ana, TODAY);
		expect(practice.TAUGHT).toHaveLength(38);
		expect(got.chars.map((c) => c.char).slice(0, 6).join('')).toBe('teanoi');
		expect(got.chars.find((c) => c.char === 't')).toEqual({ char: 't', level: 4, heard: 5, correct: 5 });
		expect(got.chars.find((c) => c.char === 'n')).toMatchObject({ level: 1, heard: 5, correct: 0 });
		expect(got.chars.find((c) => c.char === 'z')).toMatchObject({ level: 0, heard: 0 });
		expect(got.copied).toBe(4);
		expect(got.calendar.find((c) => c.day === TODAY)!.state).toBe('done');
		expect(got.calendarText).toBe('The last five weeks: 1 day met the goal, 0 days had some practice.');
		expect(practice.summary(ana, TODAY).lately.map((n) => n.text)).toEqual(['10 minutes. Today’s goal is reached.', 'Copy mode on Telegraph Boy: 75%.']);

		expect(practice.progress(ben, TODAY)).toMatchObject({ copied: 0, weakest: null });
		expect(practice.summary(ben, TODAY).lately).toEqual([]);
		db.run('delete from copy_rounds');
		db.run('delete from copy_chars');
	});
});
