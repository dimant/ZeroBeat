// The photographs and voice clips. They are built into files named after their contents, so a
// browser may keep them for good and never asks again; a changed file gets a new name.
const images = import.meta.glob<string>('./assets/img/*', { eager: true, query: '?url', import: 'default' });
const clips = import.meta.glob<string>('./assets/voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/** A course's photograph, 480 or 960 pixels wide. */
export const photo = (name: string, width: 480 | 960): string => images[`./assets/img/${name}-${width}.webp`];
/** The square cover for the lock screen. */
export const cover = (name: string): string => images[`./assets/img/${name}-cover.jpg`];
/** A voice clip by its name: "alpha". */
export const voice = (name: string): string => clips[`./assets/voice/${name}.mp3`];
