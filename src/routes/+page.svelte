<script lang="ts">
	import Code from '#lib/Code.svelte';
	import Icon from '#lib/Icon.svelte';
	import { LESSONS, course, lesson } from '#lib/morse/lessons.ts';
	import { clockTime, isPlaying, player, toggle } from '#lib/player.svelte.ts';
	import { settings } from '#lib/settings.svelte.ts';

	const at = $derived(course(settings.course)!);
	const on = $derived(lesson(settings.lesson)!);
	const playing = $derived(isPlaying(settings.course, settings.lesson));
</script>

<svelte:head><title>Practice — ZeroBeat</title></svelte:head>

<main class="practice">
	<section class="sheet hero">
		<img class="photo" src="/img/{at.photo}.png" alt={at.alt} width="960" height="540" />
		<div class="pad">
			<p class="kicker">{at.title} · Lesson {on.number} of {LESSONS.length}</p>
			<div class="lesson"><span class="n num">{on.number}</span><h1>{on.title}</h1></div>
			<div class="chars" role="img" aria-label="Characters in this lesson: {[...on.chars].join(' ')}">
				{#each on.chars as char}<div><b>{char}</b><Code {char} /></div>{/each}
			</div>
			<div class="go">
				<button class="play" aria-label={playing ? 'Stop' : `Play lesson ${on.number}`} onclick={() => toggle(settings.course, settings.lesson)}>
					<Icon name={playing ? 'stop' : 'play'} />
				</button>
				<p aria-live="polite">
					{playing ? `Playing · ${clockTime(player.seconds)}` : 'Play'}
					<small class="num">{settings.sound.wpm} wpm, spaced at {settings.sound.farnsworth} · {settings.sound.frequency} Hz</small>
				</p>
			</div>
			<div class="links"><a class="btn" href="/lessons/{at.id}">Change lesson</a><a class="btn" href="/settings">Change speed</a></div>
		</div>
	</section>
	<section class="sheet pad note"><b>This practice is not being recorded.</b>Accounts, which keep your minutes and your streak, are on their way.</section>
</main>
