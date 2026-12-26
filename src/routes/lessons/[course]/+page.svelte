<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { LESSONS } from '#lib/morse/lessons.ts';
	import { isPlaying, toggle } from '#lib/player.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const c = $derived(data.course);
</script>

<svelte:head><title>{c.title} — ZeroBeat</title></svelte:head>

<main class="lessons">
	<h1 class="crumb"><a href="/lessons" aria-label="Back to courses"><Icon name="back" /></a>{c.title}</h1>
	<div class="side wide">
		<section class="sheet course"><img class="photo" src="/img/{c.photo}.png" alt={c.alt} width="960" height="540" /><p>{c.summary}</p><p class="state">Tap a lesson to play it, tap again to stop.</p></section>
	</div>
	<div class="sheet rows">
		{#each LESSONS as l (l.number)}
			<button aria-pressed={isPlaying(c.id, l.number)} aria-label="{isPlaying(c.id, l.number) ? 'Stop' : 'Play'} lesson {l.number}, {l.title}" onclick={() => toggle(c.id, l.number)}>
				<span class="n num">{l.number}</span>
				<span><strong>{l.title}</strong><em>{l.chars}</em></span>
				<span class="st"><Icon name={isPlaying(c.id, l.number) ? 'stop' : 'play'} /></span>
			</button>
		{/each}
	</div>
</main>
