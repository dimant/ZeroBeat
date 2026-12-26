<script lang="ts">
	import { COURSES, lesson } from '#lib/morse/lessons.ts';
	import { settings } from '#lib/settings.svelte.ts';
</script>

<svelte:head><title>Lessons — ZeroBeat</title></svelte:head>

<main class="courses">
	{#each COURSES as c, i (c.id)}
		<a class="sheet course" href="/lessons/{c.id}">
			<h2>{c.title}</h2>
			<img class="photo" src="/img/{c.photo}.png" alt="" width="960" height="540" loading={i > 1 ? 'lazy' : 'eager'} />
			<p>{c.summary}</p>
			<p class="state num">{settings.course === c.id ? `You were on lesson ${settings.lesson}, ${lesson(settings.lesson)!.title}` : '10 lessons'}</p>
		</a>
	{/each}
</main>
