import { error, json } from '@sveltejs/kit';
import { answer } from '#lib/server/copy.ts';
import type { RequestHandler } from './$types';

/** One group of Copy mode from somebody signed in. A visitor's round is marked in their browser only. */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user || !locals.today) error(401, 'Sign in first.');
	const given = await request.json().catch(() => null);
	const result = given && typeof given === 'object' ? answer(locals.user.id, locals.today, given) : undefined;
	if (!result) error(400, 'That group is not from the lesson.');
	return json(result);
};
