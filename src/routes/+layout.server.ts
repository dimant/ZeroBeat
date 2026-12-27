import { hasSettings, settingsOf } from '#lib/server/account.ts';
import { summary } from '#lib/server/practice.ts';
import type { LayoutServerLoad } from './$types';

/** Who is signed in, with their settings and their practice; nothing for a visitor. */
export const load: LayoutServerLoad = ({ locals }) => {
	const user = locals.user;
	if (!user || !locals.today) return { account: null, practice: null };
	return {
		// `isNew`: nothing saved yet, so what this browser kept as a visitor becomes theirs (settings.svelte.ts).
		account: { username: user.username, isAdmin: user.isAdmin, timezone: user.timezone, settings: settingsOf(user.id), isNew: !hasSettings(user.id), zoneGiven: user.zoneGiven },
		practice: summary(user.id, locals.today)
	};
};
