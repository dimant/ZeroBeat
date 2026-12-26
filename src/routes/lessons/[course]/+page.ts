import { error } from '@sveltejs/kit';
import { course } from '#lib/morse/lessons.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params, data }) => {
	const found = course(params.course);
	if (!found) error(404, 'Not found');
	return { ...data, course: found };
};
