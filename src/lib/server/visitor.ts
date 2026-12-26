import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { COOKIE, startSession, type SessionCookie } from './auth.ts';

/**
 * The visitor's address, for counting failed sign-ins. Cloudflare names it on the public name; on
 * the private one the proxy does.
 */
export function addressOf(event: RequestEvent): string {
	const h = event.request.headers;
	return h.get('cf-connecting-ip') ?? h.get('x-forwarded-for')?.split(',').pop()?.trim() ?? 'unknown';
}

export function setSessionCookie(cookies: Cookies, session: SessionCookie) {
	cookies.set(COOKIE, session.token, { path: '/', httpOnly: true, secure: true, sameSite: 'strict', expires: session.expires });
}

/** Signs this browser in as the user. */
export const signInAs = (cookies: Cookies, userId: number) => setSessionCookie(cookies, startSession(userId));
