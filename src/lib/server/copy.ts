// Copy mode as the server keeps it: rounds, and how well each character is copied. The server
// marks the group itself. Every query names the user id.
import { ROUND, mark } from '../copy.ts';
import { lesson } from '../morse/lessons.ts';
import { LIMITS } from '../settings.ts';
import { all, atomic, get, run } from './db.ts';

export type Answer = { id?: unknown; lesson?: unknown; wpm?: unknown; farnsworth?: unknown; sent?: unknown; typed?: unknown };
type RoundRow = { id: number; day: string; lesson: number; groups: number; chars: number; correct: number };

const within = (value: unknown, [min, max]: [number, number]) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(Math.round(value), min), max) : 0);

/**
 * Records one group of a round. Without an `id`, or once a round is full, it opens a new round.
 * Returns the round as it stands, or nothing if the group could not have come from the lesson.
 */
export function answer(userId: number, today: string, given: Answer): { id: number; groups: number; chars: number; correct: number } | undefined {
	const from = typeof given.lesson === 'number' ? lesson(given.lesson) : undefined;
	if (!from || typeof given.sent !== 'string' || typeof given.typed !== 'string') return undefined;
	const sent = given.sent.toLowerCase();
	if (sent.length < LIMITS.groupSize[0] || sent.length > LIMITS.groupSize[1] || [...sent].some((char) => !from.chars.includes(char))) return undefined;
	const marks = mark(sent, given.typed.slice(0, 40));
	const right = marks.filter(Boolean).length;

	return atomic(() => {
		let round = typeof given.id === 'number' ? get<RoundRow>('select * from copy_rounds where id = ? and user_id = ?', given.id, userId) : undefined;
		if (!round || round.groups >= ROUND || round.lesson !== from.number) {
			const id = Number(
				run(
					'insert into copy_rounds (user_id, day, lesson, wpm, farnsworth, started_at) values (?, ?, ?, ?, ?, ?)',
					userId,
					today,
					from.number,
					within(given.wpm, LIMITS.wpm),
					within(given.farnsworth, LIMITS.farnsworth),
					new Date().toISOString()
				).lastInsertRowid
			);
			round = { id, day: today, lesson: from.number, groups: 0, chars: 0, correct: 0 };
		}
		run('update copy_rounds set groups = groups + 1, chars = chars + ?, correct = correct + ? where id = ? and user_id = ?', sent.length, right, round.id, userId);
		[...sent].forEach((char, i) =>
			run(
				`insert into copy_chars (user_id, char, heard, correct) values (?, ?, 1, ?)
				 on conflict (user_id, char) do update set heard = heard + 1, correct = correct + excluded.correct`,
				userId,
				char,
				marks[i] ? 1 : 0
			)
		);
		return { id: round.id, groups: round.groups + 1, chars: round.chars + sent.length, correct: round.correct + right };
	});
}

/** Characters sent and copied right in Copy mode, per lesson number. */
export function copyByLesson(userId: number): Record<number, { chars: number; correct: number }> {
	const rows = all<{ lesson: number; chars: number; correct: number }>(
		'select lesson, sum(chars) as chars, sum(correct) as correct from copy_rounds where user_id = ? group by lesson having sum(chars) > 0',
		userId
	);
	return Object.fromEntries(rows.map((r) => [r.lesson, { chars: r.chars, correct: r.correct }]));
}

/** How often each character was sent and copied right. */
export const copyByChar = (userId: number) => all<{ char: string; heard: number; correct: number }>('select char, heard, correct from copy_chars where user_id = ? order by char', userId);
