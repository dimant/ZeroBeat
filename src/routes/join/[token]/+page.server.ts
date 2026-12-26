import { fail, redirect } from '@sveltejs/kit';
import { saveSettings, setGoal } from '#lib/server/account.ts';
import { COOKIE, LINK_GONE, MIN_PASSWORD, USERNAME_RULE, endSession, isLocked, linkFor, redeem } from '#lib/server/auth.ts';
import { signInAs } from '#lib/server/visitor.ts';
import { DEFAULT_GOAL, GOALS, parse } from '#lib/settings.ts';
import type { Actions, PageServerLoad } from './$types';

/** Where every one-time link leads: join from an invite, or choose a new password. */
export const load: PageServerLoad = ({ params, locals }) => {
	const link = linkFor(params.token);
	return {
		link: link ? { kind: link.kind, username: link.username ?? null } : null,
		rule: USERNAME_RULE,
		minPassword: MIN_PASSWORD,
		goals: GOALS,
		defaultGoal: DEFAULT_GOAL,
		// Somebody signed in who opens a link: it may not be meant for this account. A reset
		// link for their own account needs no remark.
		signedInAs: locals.user && locals.user.id !== link?.userId ? locals.user.username : null
	};
};

export const actions: Actions = {
	default: async ({ request, params, cookies }) => {
		const form = await request.formData();
		const username = String(form.get('username') ?? '').trim();
		const goal = String(form.get('goal') ?? '');
		const joining = linkFor(params.token)?.kind !== 'reset';
		const user = await redeem(params.token, username, String(form.get('password') ?? ''), String(form.get('timezone') ?? ''));
		if ('error' in user) return fail(user.error === LINK_GONE ? 410 : 400, { username, goal, ...user });

		if (joining) {
			setGoal(user.id, goal);
			// What this browser kept as a visitor becomes the account's settings.
			const kept = String(form.get('kept') ?? '');
			if (kept && kept.length < 2000) saveSettings(user.id, parse(kept));
		}

		// This browser now belongs to the account the link was for.
		endSession(cookies.get(COOKIE));
		// A reset does not unlock a locked account.
		if (isLocked(user.id)) {
			cookies.delete(COOKIE, { path: '/' });
			redirect(303, '/signin');
		}
		signInAs(cookies, user.id);
		redirect(303, '/');
	}
};
