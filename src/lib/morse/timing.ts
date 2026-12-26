// When each dit and dah of a text sounds.
//
// Speed is in words per minute by the PARIS standard: the word PARIS and the space after it
// are 50 units, so one unit (a dit) lasts 1.2 / wpm seconds. A dah is 3 units, the gap inside
// a character 1, between characters 3, between words 7.
//
// Farnsworth spacing sends each character at `wpm` but stretches the gaps between characters
// and words so that the overall speed is `farnsworth` (ARRL's method: the 19 units of gap in
// PARIS share the extra time, 3 parts to a character gap and 7 to a word gap).

export type Speed = { wpm: number; farnsworth: number };
export type Tone = { start: number; duration: number };
export type Keying = { tones: Tone[]; duration: number };

export function units({ wpm, farnsworth }: Speed): { unit: number; charGap: number; wordGap: number } {
	const unit = 1.2 / wpm;
	if (farnsworth >= wpm) return { unit, charGap: 3 * unit, wordGap: 7 * unit };
	const gaps = (60 * wpm - 37.2 * farnsworth) / (farnsworth * wpm); // seconds of gap in one PARIS
	return { unit, charGap: (3 * gaps) / 19, wordGap: (7 * gaps) / 19 };
}

/**
 * The keying of `text`, in seconds from its start. A space is a word gap. The duration
 * includes the gap after the last character: a word gap if the text ends in a space, a
 * character gap otherwise, so that keyings can follow each other.
 */
export function keying(text: string, code: Record<string, string>, speed: Speed): Keying {
	const { unit, charGap, wordGap } = units(speed);
	const tones: Tone[] = [];
	let at = 0;
	let pending = 0; // the gap owed before the next character
	for (const char of text.toLowerCase()) {
		if (char === ' ') {
			if (pending) pending = wordGap;
			continue;
		}
		const marks = code[char];
		if (!marks) continue;
		at += pending;
		for (const [i, mark] of [...marks].entries()) {
			if (i) at += unit;
			const duration = mark === '-' ? 3 * unit : unit;
			tones.push({ start: at, duration });
			at += duration;
		}
		pending = charGap;
	}
	return { tones, duration: at + pending };
}
