import type { Handle } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import { todayIn } from '#lib/days.ts';
import { COOKIE, markSeen, userFor } from '#lib/server/auth.ts';
import { setSessionCookie } from '#lib/server/visitor.ts';

// The trainer is open to everybody. A page or endpoint that needs an account says so itself.
export const handle: Handle = async ({ event, resolve }) => {
	const started = performance.now();
	const path = event.url.pathname;

	const token = event.cookies.get(COOKIE);
	const session = userFor(token);
	if (session) {
		event.locals.user = session.user;
		event.locals.today = todayIn(session.user.timezone);
		markSeen(session.user.id, event.locals.today);
		// A session lasts 30 days from the last visit, so the cookie moves with it.
		if (session.renewed) setSessionCookie(event.cookies, { token: token!, expires: session.renewed });
	}

	const response = await resolve(event);
	// Pages differ by who is signed in: nothing in between may keep or show them.
	response.headers.set('cache-control', 'private, no-store');
	// Other sites never learn the address (an invite link holds a secret). Not `no-referrer`: with
	// it a browser sends `Origin: null` on a plain form post, and the cross-site check refuses it.
	response.headers.set('referrer-policy', 'same-origin');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('x-content-type-options', 'nosniff');
	if (!dev) response.headers.set('strict-transport-security', 'max-age=31536000');

	// Request log on standard output, which Docker collects. One-time links carry their secret
	// in the path, so it is left out; the health check would only be noise.
	if (path !== '/healthz') {
		const shown = path.startsWith('/join/') ? '/join/…' : path;
		console.log(`${new Date().toISOString()} ${event.request.method} ${shown} ${response.status} ${Math.round(performance.now() - started)}ms`);
	}
	return response;
};
