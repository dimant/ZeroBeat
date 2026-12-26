// The ten lessons and four courses, as in the Android app (tag android-v4.5).

export type Lesson = { number: number; title: string; chars: string };

export const LESSONS: Lesson[] = [
	['Telegraph Boy', 'tean'],
	['Wichita Lineman', 'teanois14'],
	['Lend Me Your Ears', 'ois14rhd25'],
	['Radio Relay', '14rhd25luc'],
	['Communication Breakdown', '25lucmw36?'],
	['New Paragraph', 'mw36?fy'],
	['Persistence Prevails', '36?fypg79/'],
	['Lake Erie Swing', 'pg79/bv'],
	['Final Countdown', 'bvkj80'],
	['Graduation', 'kj80xqz']
].map(([title, chars], i) => ({ number: i + 1, title, chars }));

export const lesson = (number: number): Lesson | undefined => LESSONS[number - 1];

export type CourseId = 'beginner' | 'intermediate' | 'advanced' | 'sending';
export type Course = { id: CourseId; title: string; summary: string; photo: string; alt: string };

export const COURSES: Course[] = [
	{ id: 'beginner', title: 'Beginner', summary: 'Learn each symbol separately.', photo: 'telegraph_boy', alt: 'A telegraph messenger in a cap working a key.' },
	{ id: 'intermediate', title: 'Intermediate', summary: 'Learn symbols by first listening to morse and then to voice.', photo: 'telegraph_lesson', alt: 'Two men at a table: one in headphones writes down what he hears, the other watches.' },
	{ id: 'advanced', title: 'Advanced', summary: 'Learn symbols by listening only to morse.', photo: 'marine_field_telegraph', alt: 'Two men outdoors working a field telegraph set on a tree stump.' },
	{ id: 'sending', title: 'Sending Practice', summary: 'Send the group you received.', photo: 'sending_practice', alt: 'A Morse key on top of a radio transceiver.' }
];

export const course = (id: string): Course | undefined => COURSES.find((c) => c.id === id);
