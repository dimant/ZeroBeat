import { enhance, type SubmitFunction } from '$app/forms';

/** `enhance` as an attachment: `<form method="POST" {@attach enhanced()}>`. */
export const enhanced = (submit?: SubmitFunction) => (form: HTMLFormElement) => {
	const action = enhance(form, submit);
	return () => action.destroy();
};
