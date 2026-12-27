// Signing in with the diman.dev account: the sign-in service's client library, set up from the
// environment. The library answers /auth/login, /auth/callback and /auth/logout, keeps the
// sign-in in one encrypted cookie, and says who is signed in and with which roles.
import { createAuth, type Auth } from '@dimant/oauth-client/sveltekit';

const need = (name: string): string => {
	const value = process.env[name];
	if (!value) throw new Error(`${name} is not set. Signing in needs AUTH_ISSUER, AUTH_CLIENT_SECRET and AUTH_COOKIE_SECRET (README, "Signing in").`);
	return value;
};

/** This app's public address: where the sign-in service sends people back to. */
export const origin = () => (process.env.ORIGIN ?? 'http://localhost:5173').replace(/\/$/, '');
/** The sign-in service: where people sign in, and where their password and passkeys are. */
export const issuer = () => need('AUTH_ISSUER').replace(/\/$/, '');

let made: Auth | undefined;
/** Made at the first request and not when the file loads: the build loads it without the settings. */
export const auth = (): Auth =>
	(made ??= createAuth({
		issuer: issuer(),
		// The address the service is reached at from inside the machine, if there is one.
		internalUrl: process.env.AUTH_INTERNAL_URL || undefined,
		clientId: process.env.AUTH_CLIENT_ID ?? 'zerobeat',
		clientSecret: need('AUTH_CLIENT_SECRET'),
		cookieSecret: need('AUTH_COOKIE_SECRET'),
		origin: origin(),
		afterLogout: '/'
	}));

/** How long after proving who they are a person may do what cannot be undone. */
export const FRESH_SECONDS = 5 * 60;
