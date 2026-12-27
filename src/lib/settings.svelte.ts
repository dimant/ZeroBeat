// The learner's settings and the lesson they were on, in the browser. A visitor's are kept in
// this browser; somebody signed in has theirs on the server, so they follow them to every device.
import { page } from '$app/state';
import { clean, fresh, parse, type Settings } from './settings.ts';

const KEY = 'zerobeat';

export const settings = $state<Settings>(fresh());
let signedIn = false;
let restored = $state(false);

/**
 * The settings to show. On the server, and in the browser until `restore` has run, these are the
 * account's own from the page's data: the shared state above is never written on the server,
 * where it would leak from one person's request into another's.
 */
export const shown = (): Settings => (restored ? settings : ((page.data.account?.settings as Settings | undefined) ?? settings));

const adopt = (from: Settings) => Object.assign(settings, { ...from, sound: { ...from.sound } });

/** What this browser kept as a visitor, as text. */
export function kept(): string {
	try {
		return localStorage.getItem(KEY) ?? '';
	} catch {
		return '';
	}
}

/**
 * Called once the page is in the browser: the account's settings, or what this browser kept.
 * Somebody who has just signed in for the first time (`isNew`) keeps what they had set as a
 * visitor: it becomes their account's.
 */
export function restore(account: Settings | null, isNew = false) {
	signedIn = account !== null;
	const brought = account && isNew ? kept() : '';
	adopt(brought ? parse(brought) : (account ?? parse(kept())));
	restored = true;
	if (brought) keep();
}

let pending: ReturnType<typeof setTimeout> | undefined;

/** Keeps the settings as they are now. */
export function keep() {
	if (!signedIn) {
		try {
			localStorage.setItem(KEY, JSON.stringify(settings));
		} catch {
			// Storage is off: the settings last as long as the page.
		}
		return;
	}
	// A slider sends many changes; the last one is what counts.
	clearTimeout(pending);
	const body = JSON.stringify(clean(settings));
	pending = setTimeout(() => void fetch('/settings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {}), 400);
}
