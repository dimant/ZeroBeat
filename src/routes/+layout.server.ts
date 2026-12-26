import { goalOf, settingsOf } from '#lib/server/account.ts';
import type { LayoutServerLoad } from './$types';

/** Who is signed in, with their settings; nothing for a visitor. */
export const load: LayoutServerLoad = ({ locals }) => {
	const user = locals.user;
	return { account: user ? { username: user.username, isAdmin: user.isAdmin, goal: goalOf(user.id), settings: settingsOf(user.id) } : null };
};
