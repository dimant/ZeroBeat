// Calendar dates in a user's timezone (the day boundary). A date is a
// YYYY-MM-DD string everywhere: it sorts and compares as text, and is stored as it is.

export const DEFAULT_TIMEZONE = 'UTC';

export function isTimezone(timezone: string | null | undefined): timezone is string {
	if (!timezone?.trim()) return false;
	try {
		new Intl.DateTimeFormat('en-CA', { timeZone: timezone });
		return true;
	} catch {
		return false;
	}
}

/** What to save for a timezone a browser sent: itself if known, otherwise UTC. */
export const timezoneOrDefault = (timezone: string | null | undefined): string =>
	isTimezone(timezone) ? timezone : DEFAULT_TIMEZONE;

/** The calendar date in an IANA timezone at this moment. An unknown timezone counts as UTC. */
export function todayIn(timezone: string, now = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: timezoneOrDefault(timezone), dateStyle: 'short' }).format(now);
}

export function addDays(date: string, days: number): string {
	const d = new Date(`${date}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + days);
	return d.toISOString().slice(0, 10);
}

/** Whole days from one date to another. */
export const daysBetween = (from: string, to: string): number =>
	Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A date as the app shows it: 12 Aug 2026. */
export function shortDate(date: string): string {
	const [year, month, day] = date.split('-').map(Number);
	return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** A date without its year, for a chart axis: 25 Oct. */
export const dayMonth = (date: string): string => shortDate(date).split(' ').slice(0, 2).join(' ');

/** A recent date as people say it, seen from `today`: Today, Yesterday, 3 days ago, then the date. */
export function ago(date: string | null, today: string): string {
	if (!date) return '—';
	const days = daysBetween(date, today);
	if (days <= 0) return 'Today'; // or ahead of here, for somebody further east
	if (days === 1) return 'Yesterday';
	return days < 14 ? `${days} days ago` : shortDate(date);
}
