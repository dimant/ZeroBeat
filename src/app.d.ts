import type { User } from '#lib/server/auth.ts';

declare global {
	namespace App {
		interface Locals {
			/** Who is signed in, if anybody: the trainer is open to visitors. */
			user?: User;
			/** When they last proved who they are at the sign-in service, in seconds since 1970. */
			signedInAt?: number;
			/** YYYY-MM-DD where the signed-in user's day rolls over. */
			today?: string;
		}
	}
}

export {};
