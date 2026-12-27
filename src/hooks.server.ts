import type { Handle } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import { todayIn } from '#lib/days.ts';
import { markSeen, userFor } from '#lib/server/auth.ts';
import { auth, origin } from '#lib/server/sso.ts';

// The trainer is open to everybody. A page or endpoint that needs an account says so itself.
export const handle: Handle = async ({ event, resolve }) => {
	const started = performance.now();
	const path = event.url.pathname;

	// Signing in happens at the public name: that is the address the sign-in service sends
	// people back to, and where the cookie is. Asked for at the private name, it moves there.
	// (Which name was asked is in the Host header; the address SvelteKit shows is always the public one.)
	if (path.startsWith('/auth/') && !dev && event.request.headers.get('host') !== new URL(origin()).host) {
		return new Response(null, { status: 307, headers: { location: origin() + path + event.url.search } });
	}

	// The library answers /auth/login, /auth/callback and /auth/logout itself, and says who
	// the cookie belongs to. That person's row here is what the pages go by.
	const response = await auth().handle({
		event,
		resolve: (event) => {
			const identity = auth().user(event);
			event.locals.user = undefined;
			if (identity) {
				const user = userFor(identity);
				event.locals.user = user;
				event.locals.signedInAt = identity.authTime ?? 0;
				event.locals.today = todayIn(user.timezone);
				markSeen(user.id, event.locals.today);
			}
			return resolve(event);
		}
	});
	// Pages differ by who is signed in: nothing in between may keep or show them.
	response.headers.set('cache-control', 'private, no-store');
	// Other sites never learn the address. Not `no-referrer`: with it a browser sends
	// `Origin: null` on a plain form post, and the cross-site check refuses it.
	response.headers.set('referrer-policy', 'same-origin');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('x-content-type-options', 'nosniff');
	if (!dev) response.headers.set('strict-transport-security', 'max-age=31536000');

	// Request log on standard output, which Docker collects. Only the path: what follows the
	// question mark on the way back from signing in is a code. The health check would only be noise.
	if (path !== '/healthz') {
		console.log(`${new Date().toISOString()} ${event.request.method} ${path} ${response.status} ${Math.round(performance.now() - started)}ms`);
	}
	return response;
};
