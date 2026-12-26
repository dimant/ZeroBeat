<script lang="ts">
	// The app's icons, drawn in one weight.
	const PATHS = {
		logo: 'M4.5 19v-7.2a7.5 7.5 0 0 1 15 0V19h-4.2v-6.2h1.4v-1a4.7 4.7 0 0 0-9.4 0v1h1.4V19z',
		play: 'M8 5v14l12-7z',
		stop: 'M6 6h12v12H6z',
		practice: 'M4 14v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z',
		lessons: 'M5 6h14M5 12h14M5 18h9',
		settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
		progress: 'M5 20V11M12 20V4M19 20v-6',
		back: 'M14 6l-6 6 6 6'
	};
	const FILLED = ['logo', 'play', 'stop'];
	let { name }: { name: keyof typeof PATHS } = $props();
</script>

{#if FILLED.includes(name)}
	<svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} fill="currentColor" /></svg>
{:else}
	<svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
{/if}
