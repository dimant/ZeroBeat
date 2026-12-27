import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	// Never folded into the page as data: the media policy would refuse them, and they could not be cached apart.
	build: { assetsInlineLimit: 0 },
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},

			// One Node server, run in a container on the VPS.
			adapter: adapter(),

			// The app answers at two names. ORIGIN names the public one; forms sent from the
			// private one are as welcome.
			csrf: { trustedOrigins: ['https://zerobeat.ts.diman.dev'] },

			// Everything the page loads comes from the app itself: scripts, styles, fonts, the
			// photographs and the voice clips.
			csp: {
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					'style-src': ['self'],
					'style-src-attr': ['unsafe-inline'],
					'img-src': ['self', 'data:'],
					// blob: lessons are rendered into sound files in memory (src/lib/audio/player.ts).
					'media-src': ['self', 'blob:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					// Signing out is a form, and ends at the sign-in service and back here.
					'form-action': ['self', 'https://auth.diman.dev'],
					'frame-ancestors': ['none']
				}
			}
		})
	]
});
