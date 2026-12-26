import { error, fail } from '@sveltejs/kit';
import { cancelInvite, deleteUser, invite, overview, resetLink, setLocked } from '#lib/server/admin.ts';
import { linkUrl } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

/** The admin page answers "not found" to everybody but administrators. */
function admin(locals: App.Locals) {
	if (!locals.user?.isAdmin || !locals.today) error(404, 'Not found');
	return { user: locals.user, today: locals.today };
}

export const load: PageServerLoad = ({ locals }) => {
	const { today } = admin(locals);
	return { today, ...overview(today) };
};

const id = async ({ request }: RequestEvent) => Number((await request.formData()).get('id'));

export const actions: Actions = {
	// A link is in this one answer and nowhere else: only its hash is stored.
	invite: async ({ request, locals }) => {
		admin(locals);
		const note = String((await request.formData()).get('note') ?? '').trim();
		return { made: { what: note ? `Invitation for ${note.slice(0, 80)}` : 'Invitation', life: 'It works once, for 7 days.', link: linkUrl(invite(note)) } };
	},
	cancel: async (event) => {
		admin(event.locals);
		cancelInvite(await id(event));
	},
	reset: async (event) => {
		admin(event.locals);
		const made = resetLink(await id(event)) ?? error(404, 'Not found');
		return { made: { what: `Password reset link for ${made.username}`, life: 'It works once, for 24 hours.', link: linkUrl(made.token) } };
	},
	lock: async (event) => {
		admin(event.locals);
		if (!setLocked(await id(event), true)) return fail(400, { wrong: 'An administrator cannot be locked.' });
	},
	unlock: async (event) => {
		admin(event.locals);
		setLocked(await id(event), false);
	},
	delete: async ({ request, locals }) => {
		admin(locals);
		const form = await request.formData();
		if (!deleteUser(Number(form.get('id')), String(form.get('username') ?? ''))) return fail(400, { wrong: 'Type the username exactly as shown. Nothing was deleted.' });
	}
};
