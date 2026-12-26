import { describe, expect, it } from 'vitest';
import { duration, tally, week, type Day } from './streaks.ts';

const full = (day: string, goal = 10): Day => ({ day, seconds: goal * 60, goal });
const some = (day: string, seconds: number, goal = 10): Day => ({ day, seconds, goal });

describe('the streak', () => {
	it('is nothing before any practice', () => {
		expect(tally([], '2027-03-10')).toEqual({ streak: 0, longest: 0, practised: 0, seconds: 0 });
	});
	it('counts consecutive days that reached the goal, up to today', () => {
		const days = [full('2027-03-08'), full('2027-03-09'), full('2027-03-10')];
		expect(tally(days, '2027-03-10')).toMatchObject({ streak: 3, longest: 3, practised: 3, seconds: 1800 });
	});
	it('is not broken by a today that is not over', () => {
		const days = [full('2027-03-08'), full('2027-03-09'), some('2027-03-10', 240)];
		expect(tally(days, '2027-03-10').streak).toBe(2);
		expect(tally(days.slice(0, 2), '2027-03-10').streak).toBe(2);
	});
	it('goes back to zero after a missed day, and the rest stays', () => {
		const days = [full('2027-03-05'), full('2027-03-06'), full('2027-03-07'), some('2027-03-08', 599)];
		expect(tally(days, '2027-03-09')).toEqual({ streak: 0, longest: 3, practised: 4, seconds: 2399 });
		expect(tally([...days, full('2027-03-09')], '2027-03-09').streak).toBe(1);
	});
	it('needs the whole goal: one second short is not a day', () => {
		expect(tally([some('2027-03-10', 599)], '2027-03-10').streak).toBe(0);
		expect(tally([some('2027-03-10', 600)], '2027-03-10').streak).toBe(1);
	});
	it('judges each day by the goal it had, so a new goal does not rewrite the past', () => {
		const days = [full('2027-03-08', 5), full('2027-03-09', 5), some('2027-03-10', 300, 20)];
		expect(tally(days, '2027-03-10').streak).toBe(2);
	});
	it('runs across months and years, and does not mind the order of the rows', () => {
		const days = [full('2027-01-01'), full('2026-12-30'), full('2026-12-31'), full('2027-02-28'), full('2027-03-01')];
		expect(tally(days, '2027-03-01')).toMatchObject({ streak: 2, longest: 3 });
	});
});

describe('the week', () => {
	it('runs Monday to Sunday around today', () => {
		// 10 March 2027 is a Wednesday.
		const got = week([full('2027-03-08'), some('2027-03-09', 200), some('2027-03-10', 59), full('2027-03-07')], '2027-03-10');
		expect(got.map((d) => d.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
		expect(got.map((d) => d.state)).toEqual(['done', 'part', 'none', 'ahead', 'ahead', 'ahead', 'ahead']);
		expect(got.map((d) => d.minutes)).toEqual([10, 3, 0, 0, 0, 0, 0]);
		expect(got.filter((d) => d.today).map((d) => d.day)).toEqual(['2027-03-10']);
	});
	it('starts on the Monday before when today is a Sunday', () => {
		expect(week([], '2027-03-14')[0].day).toBe('2027-03-08');
		expect(week([], '2027-03-15')[0].day).toBe('2027-03-15');
	});
});

it('writes a length of time plainly', () => {
	expect([0, 59, 60, 3599, 3600, 4210, 81600].map((s) => duration(s))).toEqual(['0 min', '0 min', '1 min', '59 min', '1 h 00 min', '1 h 10 min', '22 h 40 min']);
	expect([59, 4210].map((s) => duration(s, true))).toEqual(['0 min', '1 h 10']);
});
