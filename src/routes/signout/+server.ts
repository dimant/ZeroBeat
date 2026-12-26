import { redirect } from '@sveltejs/kit';
import { COOKIE, endSession } from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

/** Ends this browser's session on the server, not only its cookie. */
export const POST: RequestHandler = ({ cookies }) => {
	endSession(cookies.get(COOKIE));
	cookies.delete(COOKIE, { path: '/' });
	redirect(303, '/');
};
