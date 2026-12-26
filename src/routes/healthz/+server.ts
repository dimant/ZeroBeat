import { get } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

/** For the container's health check: the app is up and the database answers. */
export const GET: RequestHandler = () => {
	get('select 1');
	return new Response('ok');
};
