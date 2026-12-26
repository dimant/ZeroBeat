<script lang="ts">
	import { page } from '$app/state';

	const missing = $derived(page.status === 404);
</script>

<svelte:head><title>{missing ? 'Not found' : 'Something went wrong'} — ZeroBeat</title></svelte:head>

<main>
	<section class="sheet pad note">
		<b>{missing ? 'There is nothing here' : 'Something went wrong'}</b>
		{missing ? 'The page you asked for does not exist.' : 'That did not work. Try again in a moment.'}
		<a class="tl" href="/">Back to Practice</a>
	</section>
</main>
