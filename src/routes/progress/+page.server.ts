import { redirect } from '@sveltejs/kit';
import { progress } from '#lib/server/practice.ts';
import type { PageServerLoad } from './$types';

/** Progress is an account's: a visitor has none to show. */
export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user || !locals.today) redirect(303, '/auth/login?next=/progress');
	return { progress: progress(locals.user.id, locals.today) };
};
