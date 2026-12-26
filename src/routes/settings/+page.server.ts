import { error, fail } from '@sveltejs/kit';
import { todayIn } from '#lib/days.ts';
import { setGoal, setTimezone, timezones } from '#lib/server/account.ts';
import { GOALS } from '#lib/settings.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({ goals: GOALS, timezones: locals.user ? timezones() : [] });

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
};
