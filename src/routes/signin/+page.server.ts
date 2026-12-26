import { fail, redirect } from '@sveltejs/kit';
import { blocked, signIn } from '#lib/server/auth.ts';
import { addressOf, signInAs } from '#lib/server/visitor.ts';
import type { Actions, PageServerLoad } from './$types';

// Only a path on this site: never somewhere else.
const safe = (next: string | null) => (next && /^\/[a-z0-9/_?=&-]*$/i.test(next) && !next.startsWith('//') ? next : '/');

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, safe(url.searchParams.get('next')));
};

export const actions: Actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const username = String(form.get('username') ?? '').trim();
		const password = String(form.get('password') ?? '');
		const address = addressOf(event);

		if (blocked(username, address)) return fail(429, { username, error: 'Too many attempts. Try again in 15 minutes.' });
		const user = await signIn(username, password, address);
		// One message for any failure; "locked" is said only when the password was right.
		if (user === 'locked') return fail(403, { username, error: 'This account is locked. Ask the site owner.' });
		if (!user) return fail(400, { username, error: 'Wrong username or password.' });

		signInAs(event.cookies, user.id);
		redirect(303, safe(event.url.searchParams.get('next')));
	}
};
