import { error, fail, redirect } from '@sveltejs/kit';
import { todayIn } from '#lib/days.ts';
import { deleteAccount, setGoal, setTimezone, timezones } from '#lib/server/account.ts';
import { FRESH_SECONDS, issuer } from '#lib/server/sso.ts';
import { GOALS } from '#lib/settings.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({
	goals: GOALS,
	timezones: locals.user ? timezones() : [],
	// Where the password, passkeys and signed-in devices are looked after.
	accountUrl: locals.user ? `${issuer()}/account` : null
});

export const actions: Actions = {
	/** The daily goal and the timezone; either may be left out. */
	practice: async ({ request, locals }) => {
		if (!locals.user) error(401, 'Sign in first.');
		const form = await request.formData();
		let zone = locals.user.timezone;
		if (form.has('timezone')) {
			if (!setTimezone(locals.user.id, form.get('timezone'))) return fail(400, { error: 'That timezone is not known.' });
			zone = String(form.get('timezone'));
		}
		// The goal holds from the learner's today on, which a new timezone may have moved.
		if (form.has('goal')) setGoal(locals.user.id, form.get('goal'), todayIn(zone));
		return { saved: true };
	},
	/**
	 * Deletes what is kept here for the person. It cannot be undone, so being signed in is not
	 * enough: they must have proved who they are in the last few minutes. If not, the page
	 * sends them to sign in again and back.
	 */
	delete: async ({ locals }) => {
		if (!locals.user) error(401, 'Sign in first.');
		if (Date.now() / 1000 - (locals.signedInAt ?? 0) > FRESH_SECONDS) return fail(403, { again: true });
		deleteAccount(locals.user.id);
		// On to signing out, as the same request: the browser sends the form again there.
		redirect(307, '/auth/logout');
	}
};
