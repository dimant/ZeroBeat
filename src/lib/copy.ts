// Copy mode: a group is sent, the learner types what they heard, and each character is marked.

/** Groups in a round. */
export const ROUND = 20;

/** What was typed, as it is compared: no spaces, case ignored. */
export const tidy = (typed: string): string => typed.toLowerCase().replace(/\s+/g, '');

/**
 * For each character sent, whether the character typed in its place was the same. Characters
 * are compared by position, as on paper: a dropped character makes the ones after it wrong.
 */
export function mark(sent: string, typed: string): boolean[] {
	const got = tidy(typed);
	return [...sent.toLowerCase()].map((char, i) => got[i] === char);
}

export const percent = (correct: number, chars: number): number => (chars ? Math.round((correct / chars) * 100) : 0);

/** The characters missed, most often first: [["c", 2], ["l", 1]]. */
export function missed(groups: { sent: string; typed: string }[]): [char: string, times: number][] {
	const count = new Map<string, number>();
	for (const g of groups) mark(g.sent, g.typed).forEach((ok, i) => ok || count.set(g.sent[i], (count.get(g.sent[i]) ?? 0) + 1));
	return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const TIMES = ['', '', ' twice', ' three times'];
/** [["c", 2], ["l", 1]] → "C twice, L". */
export const missedText = (list: [string, number][]): string =>
	list.map(([char, times]) => char.toUpperCase() + (TIMES[times] ?? ` ${times} times`)).join(', ');
