import { error, fail } from '@sveltejs/kit';
import { deleteUser, overview } from '#lib/server/admin.ts';
import type { Actions, PageServerLoad } from './$types';

/** The admin page answers "not found" to everybody but administrators. */
function admin(locals: App.Locals) {
	if (!locals.user?.isAdmin || !locals.today) error(404, 'Not found');
	return { user: locals.user, today: locals.today };
}

export const load: PageServerLoad = ({ locals }) => {
	const { today } = admin(locals);
	// Where people are invited, given the role that lets them in here, locked and reset.
	return { today, ...overview(today), peopleUrl: process.env.AUTH_ADMIN_URL || null };
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		admin(locals);
		const form = await request.formData();
		if (!deleteUser(Number(form.get('id')), String(form.get('username') ?? ''))) return fail(400, { wrong: 'Type the username exactly as shown. Nothing was deleted.' });
	}
};
