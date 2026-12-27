<script lang="ts">
	import Photo from '#lib/Photo.svelte';
	import { enhanced } from '#lib/enhance.ts';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import Code from '#lib/Code.svelte';
	import Icon from '#lib/Icon.svelte';
	import { LESSONS, course, lesson } from '#lib/morse/lessons.ts';
	import { afterListening } from '#lib/lately.ts';
	import { clockTime, isPlaying, player, toggle } from '#lib/player.svelte.ts';
	import { shown } from '#lib/settings.svelte.ts';

	let { data }: PageProps = $props();

	// Today: what the server said last while a lesson plays, otherwise what the page was given.
	const p = $derived(data.practice);

	// What is said after stopping: the minutes just heard against the day.
	const said = $derived.by(() => {
		const stopped = player.stopped;
		if (!stopped || player.playing) return undefined;
		const title = lesson(stopped.lesson)?.title ?? '';
		return afterListening(title, stopped.seconds, p ? { todaySeconds: seconds, goal: p.goal, streak: p.streak } : undefined);
	});
	const seconds = $derived(player.today ?? data.practice?.today ?? 0);
	const minutes = $derived(Math.floor(seconds / 60));

	// The device's timezone against the account's, asked once per pair.
	const ZONE_KEY = 'zerobeat-zone';
	let device = $state('');
	let kept = $state('');
	const place = (zone: string) => zone.split('/').pop()!.replaceAll('_', ' ');
	onMount(() => {
		device = Intl.DateTimeFormat().resolvedOptions().timeZone;
		kept = localStorage.getItem(ZONE_KEY) ?? '';
	});
	function keepZone() {
		kept = `${device}|${data.account?.timezone}`;
		localStorage.setItem(ZONE_KEY, kept);
	}
	const at = $derived(course(shown().course)!);
	const on = $derived(lesson(shown().lesson)!);
	const playing = $derived(isPlaying(shown().course, shown().lesson));
</script>

<svelte:head><title>Practice — ZeroBeat</title></svelte:head>

<main class="practice">
	<section class="sheet hero">
		<Photo name={at.photo} alt={at.alt} />
		<div class="pad">
			<p class="kicker">{at.title} · Lesson {on.number} of {LESSONS.length}</p>
			<div class="lesson"><span class="n num">{on.number}</span><h1>{on.title}</h1></div>
			<div class="chars" role="img" aria-label="Characters in this lesson: {[...on.chars].join(' ')}">
				{#each on.chars as char}<div><b>{char}</b><Code {char} /></div>{/each}
			</div>
			<div class="go">
				<button class="play" aria-label={playing ? 'Stop' : `Play lesson ${on.number}`} onclick={() => toggle(shown().course, shown().lesson)}>
					<Icon name={playing ? 'stop' : 'play'} />
				</button>
				<p aria-live="polite">
					{playing ? `Playing · ${clockTime(player.seconds)}` : 'Play'}
					<small class="num">{shown().sound.wpm} wpm, spaced at {shown().sound.farnsworth} · {shown().sound.frequency} Hz</small>
				</p>
			</div>
			<div class="links"><a class="btn" href="/lessons/{at.id}">Change lesson</a><a class="btn" href="/copy">Copy mode</a></div>
		</div>
	</section>
	<div class="said" aria-live="polite">{#if said}<p class="sheet pad note"><b>{said}</b></p>{/if}</div>
	{#if p}
		<section class="sheet pad today">
			<h2 class="h3">Today <span class="num">{minutes} of {p.goal} minutes</span></h2>
			<div class="meter" role="img" aria-label="{minutes} of {p.goal} minutes practised today"><i style:width="{Math.min(100, (seconds / (p.goal * 60)) * 100)}%"></i></div>
			<div class="facts">
				<div><b class="num">{p.streak}</b><span>day streak</span></div>
				<div><b class="num">{p.longest}</b><span>longest</span></div>
				<div><b class="num">{p.practised}</b><span>{p.practised === 1 ? 'day' : 'days'} practised</span></div>
			</div>
		</section>
		<section class="sheet pad weekly">
			<h2 class="h3">This week <span class="num">{p.week.reduce((sum, d) => sum + d.minutes, 0)} minutes</span></h2>
			<div class="week">
				{#each p.week as d (d.day)}
					<div class={[d.state === 'part' && 'part', (d.state === 'none' || d.state === 'ahead') && 'none', d.today && 'is-today']}>
						<b class="num">{d.state === 'ahead' ? '' : d.minutes}</b><span class="sr">{d.state === 'ahead' ? 'not yet' : `${d.minutes} minutes,`} </span>{d.label}
					</div>
				{/each}
			</div>
		</section>
		<section class="sheet pad lately">
			<h2 class="h3">Lately <a class="tl" href="/progress">Progress</a></h2>
			{#if p.lately.length}
				<div class="notes short">{#each p.lately as n (n.day + n.text)}<p><time datetime={n.day}>{n.when}</time>{n.text}</p>{/each}</div>
			{:else}
				<p class="hint">Nothing yet. What you practise shows up here.</p>
			{/if}
		</section>
		{#if device && device !== data.account?.timezone && kept !== `${device}|${data.account?.timezone}`}
			<form class="sheet pad note zone" method="post" action="/settings?/practice" {@attach enhanced()}>
				<b>This device is in {place(device)}.</b>Your days roll over at midnight in {place(data.account?.timezone ?? 'UTC')}.
				<input type="hidden" name="timezone" value={device} />
				<div class="links"><button class="btn">Use {place(device)}</button><button class="btn" type="button" onclick={keepZone}>Keep {place(data.account?.timezone ?? 'UTC')}</button></div>
			</form>
		{/if}
	{:else}
		<section class="sheet pad note">
			<b>This practice is not being recorded.</b>With an account ZeroBeat keeps your minutes, your streak and your settings on every device. <a class="tl" href="/auth/login" data-sveltekit-reload>Sign in</a> with your diman.dev account, or ask for an invitation.
		</section>
	{/if}
</main>
