<script lang="ts">
	import Photo from '#lib/Photo.svelte';
	import type { PageProps } from './$types';
	import Code from '#lib/Code.svelte';
	import Icon from '#lib/Icon.svelte';
	import { LESSONS, course, lesson } from '#lib/morse/lessons.ts';
	import { clockTime, isPlaying, player, toggle } from '#lib/player.svelte.ts';
	import { shown } from '#lib/settings.svelte.ts';

	let { data }: PageProps = $props();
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
			<div class="links"><a class="btn" href="/lessons/{at.id}">Change lesson</a><a class="btn" href="/settings">Change speed</a></div>
		</div>
	</section>
	<section class="sheet pad note">
		{#if data.account}
			<b>Signed in as {data.account.username}. Your settings follow you to every device.</b>Your daily goal is {data.account.goal} minutes. Practice is not recorded yet: minutes and streaks come with the next release.
		{:else}
			<b>This practice is not being recorded.</b>With an account ZeroBeat keeps your settings on every device, and soon your minutes and your streak. <a class="tl" href="/signin">Sign in</a>, or ask for an invitation.
		{/if}
	</section>
</main>
