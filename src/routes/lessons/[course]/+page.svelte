<script lang="ts">
	import Photo from '#lib/Photo.svelte';
	import Icon from '#lib/Icon.svelte';
	import { LESSONS } from '#lib/morse/lessons.ts';
	import { duration } from '#lib/streaks.ts';
	import { percent } from '#lib/copy.ts';
	import { isPlaying, toggle } from '#lib/player.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const c = $derived(data.course);
</script>

<svelte:head><title>{c.title} — ZeroBeat</title></svelte:head>

<main class="lessons">
	<h1 class="crumb"><a href="/lessons" aria-label="Back to courses"><Icon name="back" /></a>{c.title}</h1>
	<div class="side wide">
		<section class="sheet course"><Photo name={c.photo} alt={c.alt} /><p>{c.summary}</p><p class="state">Tap a lesson to play it, tap again to stop.</p></section>
	</div>
	<div class="sheet rows">
		{#each LESSONS as l (l.number)}
			<button aria-pressed={isPlaying(c.id, l.number)} aria-label="{isPlaying(c.id, l.number) ? 'Stop' : 'Play'} lesson {l.number}, {l.title}" onclick={() => toggle(c.id, l.number)}>
				<span class="n num">{l.number}</span>
				<span><strong>{l.title}</strong><em>{l.chars}</em></span>
				<span class="st num">{#if data.spent[l.number] >= 60 || data.copied[l.number]}<span>{#if data.spent[l.number] >= 60}<b>{duration(data.spent[l.number])}</b>{/if}{#if data.copied[l.number]}Copy {percent(data.copied[l.number].correct, data.copied[l.number].chars)}%{/if}</span>{/if}<Icon name={isPlaying(c.id, l.number) ? 'stop' : 'play'} /></span>
			</button>
		{/each}
	</div>
</main>
