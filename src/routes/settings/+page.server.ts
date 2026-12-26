import { error, fail, redirect } from '@sveltejs/kit';
import { todayIn } from '#lib/days.ts';
import { changePassword, deleteAccount, setGoal, setTimezone, timezones } from '#lib/server/account.ts';
import { COOKIE, MIN_PASSWORD } from '#lib/server/auth.ts';
import { GOALS } from '#lib/settings.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({ goals: GOALS, timezones: locals.user ? timezones() : [], minPassword: MIN_PASSWORD });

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
	}
,
	password: async ({ request, locals, cookies }) => {
		if (!locals.user) error(401, 'Sign in first.');
		const form = await request.formData();
		const text = (name: string) => String(form.get(name) ?? '');
		const wrong = await changePassword(locals.user.id, text('current'), text('password'), text('confirm'), cookies.get(COOKIE));
		if (wrong) return fail(400, wrong);
		return { changed: true };
	},
	delete: async ({ request, locals, cookies }) => {
		if (!locals.user) error(401, 'Sign in first.');
		const wrong = await deleteAccount(locals.user.id, String((await request.formData()).get('password') ?? ''));
		if (wrong) return fail(400, wrong);
		cookies.delete(COOKIE, { path: '/' });
		redirect(303, '/');
	}
};
