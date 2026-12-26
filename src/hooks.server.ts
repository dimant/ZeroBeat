import type { Handle } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';

export const handle: Handle = async ({ event, resolve }) => {
	const started = performance.now();
	const path = event.url.pathname;

	const response = await resolve(event);
	response.headers.set('referrer-policy', 'same-origin');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('x-content-type-options', 'nosniff');
	if (!dev) response.headers.set('strict-transport-security', 'max-age=31536000');

	// Request log on standard output, which Docker collects. The health check would only be noise.
	if (path !== '/healthz') {
		console.log(`${new Date().toISOString()} ${event.request.method} ${path} ${response.status} ${Math.round(performance.now() - started)}ms`);
	}
	return response;
};
