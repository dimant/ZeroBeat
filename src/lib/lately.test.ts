import { describe, expect, it } from 'vitest';
import { addDays } from './days.ts';
import { afterListening, calendar, calendarText, copyNotes, lately, level, streakNotes, todayNote, weakest, when, type Copied } from './lately.ts';
import type { Day } from './streaks.ts';

const TODAY = '2027-03-10'; // a Wednesday
const full = (day: string, goal = 10): Day => ({ day, seconds: goal * 60, goal });
const run = (from: string, length: number) => Array.from({ length }, (_, i) => full(addDays(from, i)));
const copied = (day: string, correct: number, chars = 100, lesson = 4, title = 'Radio Relay'): Copied => ({ day, lesson, title, chars, correct });

describe('naming a day', () => {
	it('says Today, Yesterday, the weekday within a week, and the date before that', () => {
		expect(['2027-03-10', '2027-03-09', '2027-03-06', '2027-03-04', '2027-03-03', '2026-12-18'].map((d) => when(d, TODAY))).toEqual([
			'Today',
			'Yesterday',
			'Saturday',
			'Thursday',
			'3 March',
			'18 December'
		]);
	});
});

describe('today', () => {
	it('is not spoken of under a minute', () => {
		expect(todayNote(undefined)).toBeUndefined();
		expect(todayNote({ day: TODAY, seconds: 59, goal: 10 })).toBeUndefined();
	});
	it('says what is done and what is left', () => {
		expect(todayNote({ day: TODAY, seconds: 380, goal: 10 })).toBe('6 minutes. 4 more to reach today’s goal.');
		expect(todayNote({ day: TODAY, seconds: 60, goal: 5 })).toBe('1 minute. 4 more to reach today’s goal.');
	});
	it('says when the goal is reached', () => {
		expect(todayNote({ day: TODAY, seconds: 600, goal: 10 })).toBe('10 minutes. Today’s goal is reached.');
		expect(todayNote({ day: TODAY, seconds: 1100, goal: 10 })).toBe('18 minutes. Today’s goal is reached.');
	});
});

describe('streaks', () => {
	it('get a line at three, seven and ten days, on the day they got there', () => {
		expect(streakNotes(run('2027-03-01', 10))).toEqual([
			{ day: '2027-03-03', text: 'Three days in a row.' },
			{ day: '2027-03-07', text: 'Seven days in a row.' },
			{ day: '2027-03-10', text: 'Ten days in a row.' }
		]);
	});
	it('use figures from fourteen on', () => {
		expect(streakNotes(run('2027-01-01', 30)).map((n) => n.text).slice(3)).toEqual(['14 days in a row.', '21 days in a row.', '30 days in a row.']);
	});
	it('start again after a missed day, without a word about it', () => {
		const days = [...run('2027-03-01', 3), ...run('2027-03-05', 3)];
		expect(streakNotes(days).map((n) => n.day)).toEqual(['2027-03-03', '2027-03-07']);
		expect(streakNotes([...run('2027-03-01', 2), { day: '2027-03-03', seconds: 599, goal: 10 }])).toEqual([]);
	});
});

describe('Copy mode', () => {
	it('states the day’s accuracy on a lesson', () => {
		expect(copyNotes([copied('2027-03-06', 84)])).toEqual([{ day: '2027-03-06', text: 'Copy mode on Radio Relay: 84%.' }]);
	});
	it('says so when it went up, and only then', () => {
		const texts = copyNotes([copied('2027-03-01', 77), copied('2027-03-06', 84), copied('2027-03-08', 80), copied('2027-03-09', 80)]).map((n) => n.text);
		expect(texts).toEqual(['Copy mode on Radio Relay: 77%.', 'Copy mode on Radio Relay: 84%, up from 77%.', 'Copy mode on Radio Relay: 80%.', 'Copy mode on Radio Relay: 80%.']);
	});
	it('says once that a lesson passed 90%', () => {
		const texts = copyNotes([copied('2027-03-01', 89), copied('2027-03-02', 90), copied('2027-03-03', 95)]).map((n) => n.text);
		expect(texts).toEqual([
			'Copy mode on Radio Relay: 89%.',
			'Copy mode on Radio Relay: 90%, up from 89%.',
			'Radio Relay passed 90% in Copy mode.',
			'Copy mode on Radio Relay: 95%, up from 90%.'
		]);
	});
	it('keeps lessons apart and says nothing of a few characters', () => {
		const notes = copyNotes([copied('2027-03-01', 50), copied('2027-03-02', 70, 100, 3, 'Lend Me Your Ears'), copied('2027-03-03', 19, 19)]);
		expect(notes.map((n) => n.text)).toEqual(['Copy mode on Radio Relay: 50%.', 'Copy mode on Lend Me Your Ears: 70%.']);
	});
});

describe('Lately', () => {
	it('is empty before any practice', () => {
		expect(lately([], [], TODAY)).toEqual([]);
	});
	it('puts the newest first, today’s goal before the rest of today, and stops at the limit', () => {
		const days = [...run('2027-03-01', 9), { day: TODAY, seconds: 380, goal: 10 }];
		const notes = lately(days, [copied('2027-03-06', 84), copied(TODAY, 91)], TODAY);
		expect(notes).toEqual([
			{ day: TODAY, when: 'Today', text: '6 minutes. 4 more to reach today’s goal.' },
			{ day: TODAY, when: 'Today', text: 'Copy mode on Radio Relay: 91%, up from 84%.' },
			{ day: TODAY, when: 'Today', text: 'Radio Relay passed 90% in Copy mode.' },
			{ day: '2027-03-07', when: 'Sunday', text: 'Seven days in a row.' },
			{ day: '2027-03-06', when: 'Saturday', text: 'Copy mode on Radio Relay: 84%.' },
			{ day: '2027-03-03', when: '3 March', text: 'Three days in a row.' }
		]);
		expect(lately(days, [], TODAY, 2)).toHaveLength(2);
	});
});

describe('after stopping a lesson', () => {
	const tracked = (todaySeconds: number, streak = 1, goal = 10) => ({ todaySeconds, goal, streak });
	it('says nothing for under a minute', () => {
		expect(afterListening('Radio Relay', 59, tracked(59))).toBeUndefined();
	});
	it('says what is left of the goal', () => {
		expect(afterListening('Radio Relay', 360, tracked(360))).toBe('6 minutes of Radio Relay. 4 more to reach today’s goal.');
		expect(afterListening('Radio Relay', 61, tracked(599))).toBe('1 minute of Radio Relay. 1 more to reach today’s goal.');
	});
	it('says when these minutes reached the goal, with the streak if there is one', () => {
		expect(afterListening('Radio Relay', 720, tracked(720))).toBe('12 minutes of Radio Relay. That is today’s goal.');
		expect(afterListening('Radio Relay', 240, tracked(600, 13))).toBe('4 minutes of Radio Relay. That is today’s goal, and 13 days in a row.');
	});
	it('gives the day’s total when the goal had been reached before', () => {
		expect(afterListening('Radio Relay', 300, tracked(1080, 13))).toBe('5 minutes of Radio Relay. 18 minutes today.');
	});
	it('tells a visitor that it was not recorded', () => {
		expect(afterListening('Radio Relay', 300)).toBe('5 minutes of Radio Relay. Not recorded: you are not signed in.');
	});
});

describe('characters', () => {
	it('fall into five levels', () => {
		const at = (correct: number, heard = 100) => level({ char: 'c', heard, correct });
		expect([level(undefined), at(0, 0), at(0), at(69), at(70), at(84), at(85), at(94), at(95), at(100)]).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
	});
	it('name the one missed most, once it has been sent ten times', () => {
		const chars = [{ char: 'c', heard: 10, correct: 3 }, { char: 'k', heard: 9, correct: 0 }, { char: 't', heard: 40, correct: 39 }, { char: 'l', heard: 20, correct: 12 }];
		expect(weakest(chars)).toBe('C is missed most: 3 of 10 copied.');
		expect(weakest([{ char: 't', heard: 40, correct: 39 }, { char: 'k', heard: 9, correct: 0 }])).toBeUndefined();
		expect(weakest([])).toBeUndefined();
	});
});

describe('the last five weeks', () => {
	it('run from a Monday to the Sunday of this week', () => {
		const cal = calendar([full('2027-03-08'), { day: '2027-03-09', seconds: 120, goal: 10 }, full('2027-02-08')], TODAY);
		expect(cal).toHaveLength(35);
		expect([cal[0].day, cal[34].day]).toEqual(['2027-02-08', '2027-03-14']);
		expect(cal.slice(28).map((c) => c.state)).toEqual(['done', 'part', 'none', 'ahead', 'ahead', 'ahead', 'ahead']);
		expect(calendarText(cal)).toBe('The last five weeks: 2 days met the goal, 1 day had some practice.');
	});
});
