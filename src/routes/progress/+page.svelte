<script lang="ts">
	import { duration } from '#lib/streaks.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const p = $derived(data.practice!);
	const g = $derived(data.progress);
	const KEY = ['Not yet', 'Under 70%', '70%', '85%', '95% and up'];
</script>

<svelte:head><title>Progress — ZeroBeat</title></svelte:head>

<main class="progress">
	<h1 class="sr">Progress</h1>
	<section class="sheet pad">
		<h2 class="h3">Streak <span class="num">longest {p.longest} {p.longest === 1 ? 'day' : 'days'}</span></h2>
		<div class="facts plain">
			<div><b class="num">{p.streak}</b><span>day streak</span></div>
			<div><b class="num">{p.practised}</b><span>{p.practised === 1 ? 'day' : 'days'} practised</span></div>
			<div><b class="num">{duration(p.seconds, true)}</b><span>in all</span></div>
		</div>
		<div class="dow" aria-hidden="true"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
		<div class="cal" role="img" aria-label={g.calendarText}>
			{#each g.calendar as c (c.day)}<i class={c.state === 'part' ? 'p' : c.state === 'none' ? 'o' : c.state === 'ahead' ? 'f' : undefined}></i>{/each}
		</div>
		<div class="key"><span><i style:background="#6f665b"></i>Goal met</span><span><i style:box-shadow="inset 0 0 0 1.5px #6f665b"></i>Some practice</span></div>
	</section>
	<section class="sheet pad">
		<h2 class="h3">Characters <span class="num">{g.copied} of {g.chars.length} copied</span></h2>
		<ul class="grid40" aria-label="How well each character is copied in Copy mode">
			{#each g.chars as c (c.char)}
				<li class="a{c.level}"><span aria-hidden="true">{c.char}</span><span class="sr">{c.char.toUpperCase()}: {c.heard ? `${c.correct} of ${c.heard} copied` : 'not yet copied'}</span></li>
			{/each}
		</ul>
		<div class="key">{#each [4, 3, 2, 1, 0] as n (n)}<span><i class="a{n}"></i>{KEY[n]}</span>{/each}</div>
		<p class="hint">{g.weakest ?? (g.copied ? 'From your Copy mode rounds.' : 'Filled in by Copy mode: each character you type is marked.')}</p>
	</section>
	<section class="sheet pad lately">
		<h2 class="h3">Lately</h2>
		{#if p.lately.length}
			<div class="notes">{#each p.lately as n (n.day + n.text)}<p><time datetime={n.day}>{n.when}</time>{n.text}</p>{/each}</div>
		{:else}
			<p class="hint">Nothing yet. What you practise shows up here.</p>
		{/if}
	</section>
</main>
