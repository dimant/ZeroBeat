import { copyByLesson } from '#lib/server/copy.ts';
import { lessonSeconds } from '#lib/server/practice.ts';
import type { PageServerLoad } from './$types';

/** How long the signed-in learner has spent on each lesson of this course, and how well they copy it. */
export const load: PageServerLoad = ({ locals, params }) => ({
	spent: locals.user ? lessonSeconds(locals.user.id, params.course) : {},
	copied: locals.user ? copyByLesson(locals.user.id) : {}
});
