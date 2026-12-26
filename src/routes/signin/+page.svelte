<script lang="ts">
	import Photo from '#lib/Photo.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>Sign in — ZeroBeat</title></svelte:head>

<main class="sign">
	<section class="sheet hero">
		<Photo name="telegraph_boy" alt="A telegraph messenger in a cap working a key." />
		<form class="pad form" method="post">
			<h1>Sign in</h1>
			<p>Learn Morse code by ear, a few minutes a day.</p>
			{#if form?.error}<p class="problem" role="alert">{form.error}</p>{/if}
			<label for="u">Username</label>
			<input id="u" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" value={form?.username ?? ''} required />
			<label for="p">Password</label>
			<input id="p" name="password" type="password" autocomplete="current-password" required />
			<button class="btn solid">Sign in</button>
			<p class="alt">No account? <a href="/">Use the trainer without one</a>. Nothing is recorded until you sign in. Accounts are by invitation.</p>
			<p class="hint">Forgot your password? Ask whoever invited you for a reset link.</p>
		</form>
	</section>
</main>
