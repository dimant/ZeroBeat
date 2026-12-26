// For tests: a database of their own and a clock they control.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { vi } from 'vitest';

export const PASSWORD = 'correct horse battery';

/** Noon UTC on 10 March 2027, where every test file starts. */
export const START = new Date('2027-03-10T12:00:00Z');

/**
 * Points the app at a new, empty database and stops the clock at START. Call it before
 * importing anything that opens the database, which happens when db.ts loads.
 */
export function freshDatabase() {
	process.env.ZEROBEAT_DATA = mkdtempSync(join(tmpdir(), 'zerobeat-test-'));
	process.env.ZEROBEAT_URL = 'https://zerobeat.example';
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(START);
}

export const advance = (ms: number) => vi.setSystemTime(Date.now() + ms);
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
