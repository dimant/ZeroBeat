import { lessonSeconds } from '#lib/server/practice.ts';
import type { PageServerLoad } from './$types';

/** How long the signed-in learner has spent on each lesson of this course. */
export const load: PageServerLoad = ({ locals, params }) => ({
	spent: locals.user ? lessonSeconds(locals.user.id, params.course) : {}
});
