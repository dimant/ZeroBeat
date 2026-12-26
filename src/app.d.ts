import type { User } from '#lib/server/auth.ts';

declare global {
	namespace App {
		interface Locals {
			/** Who is signed in, if anybody: the trainer is open to visitors. */
			user?: User;
			/** YYYY-MM-DD where the signed-in user's day rolls over. */
			today?: string;
		}
	}
}

export {};
