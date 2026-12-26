import { error, json } from '@sveltejs/kit';
import { report } from '#lib/server/practice.ts';
import type { RequestHandler } from './$types';

/** A browser reporting that a lesson is playing. A visitor's practice is not recorded. */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user || !locals.today) error(401, 'Sign in first.');
	const given = await request.json().catch(() => null);
	const result = given && typeof given === 'object' ? report(locals.user.id, locals.today, given) : undefined;
	if (!result) error(400, 'That is not a lesson.');
	return json(result);
};
