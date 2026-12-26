import { describe, expect, it } from 'vitest';
import { addDays, ago, dayMonth, daysBetween, shortDate, timezoneOrDefault, todayIn } from './days.ts';

const noon = new Date('2027-03-10T12:00:00Z');

describe('today', () => {
	it.each([
		['UTC', '2027-03-10'],
		['America/Los_Angeles', '2027-03-10'], // 04:00 or 05:00 the same day
		['Asia/Tokyo', '2027-03-10'], // 21:00 the same day
		['Pacific/Kiritimati', '2027-03-11'] // UTC+14: already tomorrow
	])('is the calendar date in the user’s timezone (%s)', (timezone, date) => {
		expect(todayIn(timezone, noon)).toBe(date);
	});

	it('rolls over at local midnight', () => {
		expect(todayIn('Asia/Tokyo', new Date('2027-03-10T14:59:59Z'))).toBe('2027-03-10'); // 23:59:59 in Tokyo
		expect(todayIn('Asia/Tokyo', new Date('2027-03-10T15:00:00Z'))).toBe('2027-03-11');
	});

	it('follows daylight saving time', () => {
		// 07:30 UTC is 23:30 the day before in Seattle in winter (UTC-8), but 00:30 the same day in summer.
		expect(todayIn('America/Los_Angeles', new Date('2027-01-15T07:30:00Z'))).toBe('2027-01-14');
		expect(todayIn('America/Los_Angeles', new Date('2027-07-15T07:30:00Z'))).toBe('2027-07-15');
		expect(todayIn('America/Los_Angeles', new Date('2027-07-15T06:30:00Z'))).toBe('2027-07-14');
	});

	it('counts an unknown timezone as UTC', () => {
		expect(todayIn('Mars/Olympus_Mons', noon)).toBe('2027-03-10');
	});
});

describe('timezones from the browser', () => {
	it.each([
		['Europe/Sofia', 'Europe/Sofia'],
		['Mars/Olympus_Mons', 'UTC'],
		['', 'UTC'],
		[null, 'UTC'],
		[undefined, 'UTC']
	])('saves %s as %s', (sent, saved) => {
		expect(timezoneOrDefault(sent)).toBe(saved);
	});
});

describe('date arithmetic', () => {
	it('crosses month and year boundaries', () => {
		expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
		expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
		expect(daysBetween('2026-12-31', '2027-01-02')).toBe(2);
	});

	it('shows dates as 12 Aug 2026', () => {
		expect(shortDate('2026-08-12')).toBe('12 Aug 2026');
		expect(shortDate('2027-03-05')).toBe('5 Mar 2027');
		expect(shortDate('2026-09-11')).toBe('11 Sep 2026');
	});
});

describe('dates for the admin pages', () => {
	it('names a recent date as people say it', () => {
		const today = '2027-03-10';
		expect(ago('2027-03-10', today)).toBe('Today');
		expect(ago('2027-03-11', today)).toBe('Today'); // somebody further east
		expect(ago('2027-03-09', today)).toBe('Yesterday');
		expect(ago('2027-03-07', today)).toBe('3 days ago');
		expect(ago('2027-02-25', today)).toBe('13 days ago');
		expect(ago('2027-02-24', today)).toBe('24 Feb 2027');
		expect(ago(null, today)).toBe('—');
	});

	it('leaves the year off for a chart axis', () => {
		expect(dayMonth('2026-10-25')).toBe('25 Oct');
	});
});
