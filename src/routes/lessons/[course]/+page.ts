import { error } from '@sveltejs/kit';
import { course } from '#lib/morse/lessons.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const found = course(params.course);
	if (!found) error(404, 'Not found');
	return { course: found };
};
