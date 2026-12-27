import { beforeAll, describe, expect, it } from 'vitest';
import { fresh } from '../settings.ts';
import { freshDatabase } from './testing.ts';

let auth: typeof import('./auth.ts');
let account: typeof import('./account.ts');
let ana: number;
let ben: number;

beforeAll(async () => {
	freshDatabase();
	auth = await import('./auth.ts');
	account = await import('./account.ts');
	// As somebody who signed in with their diman.dev account for the first time.
	const join = (name: string) => auth.userFor({ sub: `sub-${name}`, username: name, roles: ['member'] }).id;
	ana = join('ana');
	ben = join('ben');
});

describe('an account', () => {
	it('starts with the defaults and a goal of 10 minutes', () => {
		expect(account.settingsOf(ana)).toEqual(fresh());
		expect(account.goalOf(ana)).toBe(10);
	});
	it('keeps its own settings and goal, and nobody else’s', () => {
		const saved = account.saveSettings(ana, { sound: { wpm: 25, noise: 300 }, course: 'sending', lesson: 6 });
		expect(saved.sound).toMatchObject({ wpm: 25, noise: 100, farnsworth: 5 });
		expect(account.settingsOf(ana)).toEqual(saved);
		expect(account.setGoal(ana, '20')).toBe(20);
		expect(account.goalOf(ana)).toBe(20);

		expect(account.settingsOf(ben)).toEqual(fresh());
		expect(account.goalOf(ben)).toBe(10);
	});
	it('refuses a goal that is not offered', () => {
		expect(account.setGoal(ben, 600)).toBe(10);
	});
	it('has nothing for somebody who does not exist', () => {
		expect(account.settingsOf(999)).toEqual(fresh());
		account.saveSettings(999, { sound: { wpm: 30 } });
		expect(account.settingsOf(ana).sound.wpm).toBe(25);
	});
});
