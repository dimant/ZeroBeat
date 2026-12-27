// The database: one SQLite file, opened when this module loads. ZEROBEAT_DATA names its folder.
//
// All SQL lives in this folder and is kept plain; usernames are looked up through a stored
// lowercase copy, timestamps are UTC ISO strings and days are YYYY-MM-DD strings.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

export const dataDir = process.env.ZEROBEAT_DATA ?? 'data';
mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(join(dataDir, 'zerobeat.db'));
db.exec('pragma journal_mode = wal; pragma foreign_keys = on;');

// The app owns its schema. Each entry runs once, in order; `pragma user_version` remembers how
// far a database has got. Never edit an entry that has been released: add one.
const MIGRATIONS = [
	`create table users (
		id integer primary key,
		username text not null,              -- as typed; shown everywhere
		username_key text not null unique,   -- lowercase; lookups and uniqueness go through this
		password_hash text not null,
		timezone text not null default 'UTC', -- IANA name; decides when the day rolls over
		joined_on text not null,             -- date
		last_seen_on text,                   -- date
		is_admin integer not null default 0,
		is_locked integer not null default 0,
		daily_goal integer not null default 10, -- minutes
		settings text                        -- JSON: sound settings and the lesson they were on
	);
	-- A signed-in browser. Deleting the row signs it out.
	create table sessions (
		token_hash text primary key,
		user_id integer not null references users (id) on delete cascade,
		created_at text not null,
		expires_at text not null
	);
	-- A one-time link to the Join page.
	create table invites (
		id integer primary key,
		kind text not null,                  -- invite | reset | admin
		token_hash text not null unique,
		note text,
		user_id integer references users (id) on delete cascade, -- reset: whose password
		created_at text not null,
		expires_at text not null,
		used_at text
	);`,
	`-- A stretch of listening to one lesson. The browser reports while it plays.
	create table practice_sessions (
		id integer primary key,
		user_id integer not null references users (id) on delete cascade,
		day text not null,                   -- the learner's date when it began
		course text not null,
		lesson integer not null,
		wpm integer not null,
		farnsworth integer not null,
		started_at text not null,
		last_at text not null,               -- the last report; what is credited is measured from here
		seconds integer not null default 0   -- credited
	);
	create index practice_sessions_user on practice_sessions (user_id, course, lesson);
	-- One row per learner and day practised: what the streak is worked out from.
	create table practice_days (
		user_id integer not null references users (id) on delete cascade,
		day text not null,
		seconds integer not null default 0,
		goal integer not null,               -- minutes: the daily goal in force on that day
		primary key (user_id, day)
	) without rowid;`,
	`-- A round of Copy mode: groups heard and typed.
	create table copy_rounds (
		id integer primary key,
		user_id integer not null references users (id) on delete cascade,
		day text not null,
		lesson integer not null,
		wpm integer not null,
		farnsworth integer not null,
		started_at text not null,
		groups integer not null default 0,
		chars integer not null default 0,    -- characters sent
		correct integer not null default 0   -- of those, copied right
	);
	create index copy_rounds_user on copy_rounds (user_id, lesson);
	-- How well a learner copies each character, over all rounds.
	create table copy_chars (
		user_id integer not null references users (id) on delete cascade,
		char text not null,
		heard integer not null default 0,
		correct integer not null default 0,
		primary key (user_id, char)
	) without rowid;`,
	`-- People sign in with their diman.dev account. sub is the sign-in service's name for a
	-- person. Passwords, sessions, one-time links and locks are the service's now, and go.
	alter table users add column sub text;
	create unique index users_sub on users (sub) where sub is not null;
	alter table users drop column password_hash;
	alter table users drop column is_locked;
	drop table sessions;
	drop table invites`,
	// Whether the person's timezone is theirs or only the one a new account starts with. The
	// service that signs people in does not know where they are; their browser says, once.
	`alter table users add column zone_given integer not null default 1`
];

const version = () => (db.prepare('pragma user_version').get() as { user_version: number }).user_version;
for (let v = version(); v < MIGRATIONS.length; v++) {
	db.exec(`begin; ${MIGRATIONS[v]}; pragma user_version = ${v + 1}; commit;`);
}

// node:sqlite returns objects without a prototype, which SvelteKit refuses to send to the page.
export function all<T>(sql: string, ...params: SQLInputValue[]): T[] {
	return db.prepare(sql).all(...params).map((r) => ({ ...r })) as T[];
}

export function get<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
	const row = db.prepare(sql).get(...params);
	return row ? ({ ...row } as T) : undefined;
}

export function run(sql: string, ...params: SQLInputValue[]) {
	return db.prepare(sql).run(...params);
}

/** Runs `work` so that either all of its changes are saved or none. */
export function atomic<T>(work: () => T): T {
	db.exec('begin immediate');
	try {
		const result = work();
		db.exec('commit');
		return result;
	} catch (error) {
		db.exec('rollback');
		throw error;
	}
}
