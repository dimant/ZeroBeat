import type { RequestHandler } from './$types';

/** For the container's health check: the app is up. */
export const GET: RequestHandler = () => new Response('ok');
