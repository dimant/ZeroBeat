<script lang="ts">
	import { page } from '$app/state';

	const missing = $derived(page.status === 404);
</script>

<svelte:head><title>{missing ? 'Not found' : 'Something went wrong'} — ZeroBeat</title></svelte:head>

<main>
	<section class="sheet pad note">
		<h1>{missing ? 'There is nothing here' : 'Something went wrong'}</h1>
		{missing ? 'The page you asked for does not exist.' : 'That did not work. Try again in a moment.'}
		<a class="btn" href="/">Back to Practice</a>
	</section>
</main>
