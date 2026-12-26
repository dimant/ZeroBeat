import { error } from '@sveltejs/kit';
import { exportData } from '#lib/server/account.ts';
import type { RequestHandler } from './$types';

/** Everything the signed-in account holds, as a file. */
export const GET: RequestHandler = ({ locals }) => {
	if (!locals.user) error(401, 'Sign in first.');
	return new Response(JSON.stringify(exportData(locals.user.id), null, '\t'), {
		headers: { 'content-type': 'application/json', 'content-disposition': `attachment; filename="zerobeat-${locals.user.username}.json"` }
	});
};
