import { beforeAll, describe, expect, it } from 'vitest';
import { freshDatabase } from './testing.ts';

let auth: typeof import('./auth.ts');
let account: typeof import('./account.ts');
let practice: typeof import('./practice.ts');
let db: typeof import('./db.ts');

beforeAll(async () => {
	freshDatabase();
	auth = await import('./auth.ts');
	account = await import('./account.ts');
	practice = await import('./practice.ts');
	db = await import('./db.ts');
});

const who = (name: string, roles = ['member'], sub = `sub-${name}`) => ({ sub, username: name, roles });
const row = (id: number) => db.get<Record<string, unknown>>('select * from users where id = ?', id)!;

describe('somebody who signs in for the first time', () => {
	it('gets a row of their own, with the defaults', () => {
		const ana = auth.userFor(who('Ana'));
		expect(ana).toMatchObject({ username: 'Ana', isAdmin: false, timezone: 'UTC' });
		expect(row(ana.id)).toMatchObject({ sub: 'sub-Ana', username_key: 'ana', joined_on: '2027-03-10', daily_goal: 10 });
		expect(account.goalOf(ana.id)).toBe(10);
	});
	it('finds the same row every time after', () => {
		const first = auth.userFor(who('ben'));
		account.setGoal(first.id, 20);
		const again = auth.userFor(who('ben'));
		expect(again.id).toBe(first.id);
		expect(account.goalOf(again.id)).toBe(20);
		expect(db.get<{ n: number }>("select count(*) as n from users where sub = 'sub-ben'")!.n).toBe(1);
	});
	it('is known by what the sign-in service calls them, not by their name', () => {
		// Two people, however alike their names: two rows, and neither finds the other's.
		const one = auth.userFor(who('carla', ['member'], 'sub-1'));
		const two = auth.userFor(who('Carla', ['member'], 'sub-2'));
		expect(two.id).not.toBe(one.id);
		expect(two.username).toBe('Carla-2');
		expect(auth.userFor(who('carla', ['member'], 'sub-1')).id).toBe(one.id);
	});
	it('keeps nothing about passwords, sessions or one-time links', () => {
		const columns = db.all<{ name: string }>("select name from pragma_table_info('users')").map((c) => c.name);
		expect(columns).toContain('sub');
		for (const gone of ['password_hash', 'is_locked']) expect(columns).not.toContain(gone);
		const tables = db.all<{ name: string }>("select name from sqlite_master where type = 'table'").map((t) => t.name);
		for (const gone of ['sessions', 'invites']) expect(tables).not.toContain(gone);
	});
});

describe('where a new person is', () => {
	it('is not known until their browser says, and then their days are days there', () => {
		const zoe = auth.userFor(who('zoe'));
		expect(zoe).toMatchObject({ timezone: 'UTC', zoneGiven: false });
		// 2027-03-10 at noon in UTC is the 11th already in Kiritimati.
		expect(account.setTimezone(zoe.id, 'Not/AZone')).toBe(false);
		expect(auth.userFor(who('zoe')).zoneGiven).toBe(false);
		expect(account.setTimezone(zoe.id, 'Pacific/Kiritimati')).toBe(true);
		expect(auth.userFor(who('zoe'))).toMatchObject({ timezone: 'Pacific/Kiritimati', zoneGiven: true });
		expect(row(zoe.id).joined_on).toBe('2027-03-11');
		// Only the first time: moving later does not move the day they joined.
		account.setTimezone(zoe.id, 'UTC');
		expect(row(zoe.id).joined_on).toBe('2027-03-11');
	});
	it('is taken as known for an account from before', () => {
		const id = Number(db.run('insert into users (username, username_key, timezone, joined_on) values (?, ?, ?, ?)', 'yan', 'yan', 'Asia/Tokyo', '2026-11-02').lastInsertRowid);
		auth.linkAccount('yan', 'sub-yan');
		expect(auth.userFor(who('yan'))).toMatchObject({ id, timezone: 'Asia/Tokyo', zoneGiven: true });
	});
});

describe('what the sign-in service says about a person', () => {
	it('decides whether they are an administrator, each time', () => {
		expect(auth.userFor(who('dan', ['member', 'admin'])).isAdmin).toBe(true);
		expect(auth.userFor(who('dan', ['member'])).isAdmin).toBe(false);
		expect(auth.userFor(who('dan', ['admin'])).isAdmin).toBe(true);
		// A role of another name is not that role.
		expect(auth.userFor(who('dan', ['administrator', 'Admin'])).isAdmin).toBe(false);
	});
});

describe('an account from before', () => {
	// As the rows were when people signed in here with a password: no `sub`.
	const before = (name: string) =>
		Number(db.run('insert into users (username, username_key, timezone, joined_on) values (?, ?, ?, ?)', name, name.toLowerCase(), 'Europe/Sofia', '2026-11-02').lastInsertRowid);

	it('is nobody’s until it is tied to a person, whatever name they sign in with', () => {
		const old = before('erin');
		practice.report(old, '2027-03-10', { course: 'beginner', lesson: 1, wpm: 15, farnsworth: 5 });
		// Somebody at the sign-in service who took the same name does not get the practice.
		const taker = auth.userFor(who('erin', ['member'], 'sub-taker'));
		expect(taker.id).not.toBe(old);
		expect(taker.username).toBe('erin-2');
	});
	it('is found by the person it was tied to, with its practice, timezone and join date', () => {
		const old = before('fred');
		account.setGoal(old, 20);
		expect(auth.linkAccount('Fred', 'sub-fred')).toBe('linked');
		const fred = auth.userFor(who('fred'));
		expect(fred).toMatchObject({ id: old, username: 'fred', timezone: 'Europe/Sofia' });
		expect(account.goalOf(fred.id)).toBe(20);
		expect(row(old)).toMatchObject({ joined_on: '2026-11-02' });
	});
	it('is tied once, to one person, and only if it exists', () => {
		before('gina');
		expect(auth.linkAccount('nobody', 'sub-x')).toBe('no such account');
		expect(auth.linkAccount('gina', 'sub-fred')).toBe('that person has an account here');
		expect(auth.linkAccount('gina', 'sub-gina')).toBe('linked');
		expect(auth.linkAccount('gina', 'sub-other')).toBe('linked already');
		expect(auth.userFor(who('gina')).username).toBe('gina');
	});
});

describe('deleting', () => {
	it('takes the row and everything that hangs on it, and the next sign-in starts afresh', () => {
		const hal = auth.userFor(who('hal'));
		practice.report(hal.id, '2027-03-10', { course: 'beginner', lesson: 1, wpm: 15, farnsworth: 5 });
		expect(account.deleteAccount(hal.id)).toBe(true);
		expect(db.get<{ n: number }>('select count(*) as n from practice_sessions where user_id = ?', hal.id)!.n).toBe(0);
		expect(db.get('select 1 from users where sub = ?', 'sub-hal')).toBeUndefined();
		const back = auth.userFor(who('hal'));
		expect(db.get<{ n: number }>('select count(*) as n from practice_sessions where user_id = ?', back.id)!.n).toBe(0);
		expect(db.get<{ n: number }>('select count(*) as n from practice_days where user_id = ?', back.id)!.n).toBe(0);
	});
});

describe('the day somebody was last here', () => {
	it('is written once a day', () => {
		const ivy = auth.userFor(who('ivy'));
		expect(auth.markSeen(ivy.id, '2027-03-10').changes).toBe(1);
		expect(auth.markSeen(ivy.id, '2027-03-10').changes).toBe(0);
		expect(auth.markSeen(ivy.id, '2027-03-11').changes).toBe(1);
	});
});
