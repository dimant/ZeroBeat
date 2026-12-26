<script lang="ts">
	import Photo from '#lib/Photo.svelte';
	import { COURSES, lesson } from '#lib/morse/lessons.ts';
	import { shown } from '#lib/settings.svelte.ts';
</script>

<svelte:head><title>Lessons — ZeroBeat</title></svelte:head>

<main class="courses">
	<h1 class="sr">Lessons</h1>
	{#each COURSES as c, i (c.id)}
		<a class="sheet course" href="/lessons/{c.id}">
			<h2>{c.title}</h2>
			<Photo name={c.photo} sizes="(min-width: 1100px) 25vw, (min-width: 760px) 50vw, 100vw" lazy={i > 1} />
			<p>{c.summary}</p>
			<p class="state num">{shown().course === c.id ? `You were on lesson ${shown().lesson}, ${lesson(shown().lesson)!.title}` : '10 lessons'}</p>
		</a>
	{/each}
</main>
