import { error, json } from '@sveltejs/kit';
import { saveSettings } from '#lib/server/account.ts';
import type { RequestHandler } from './$types';

/** Saves the signed-in learner's sound settings and the lesson they are on. */
export const PUT: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Sign in first.');
	const given = await request.json().catch(() => null);
	return json(saveSettings(locals.user.id, given));
};
