<script lang="ts">
	import Photo from '#lib/Photo.svelte';
	import { kept } from '#lib/settings.svelte.ts';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	// A link that was open when the form was sent can be gone by the time it arrives.
	const link = $derived(form?.field === 'form' ? null : data.link);
	const reset = $derived(link?.kind === 'reset');
	const errorFor = (field: string) => (form?.field === field ? form.error : null);
	const goal = $derived(Number(form?.goal) || data.defaultGoal);

	// Sent along silently: the timezone decides when the new account's day rolls over, and what
	// this browser kept as a visitor becomes the account's settings.
	let timezone = $state('');
	let visitor = $state('');
	onMount(() => {
		timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		visitor = kept();
	});
</script>

<svelte:head><title>{!link ? 'Link expired' : reset ? 'New password' : 'Join'} — ZeroBeat</title></svelte:head>

<main class="join">
	<section class="sheet hero">
		<Photo name="telegraph_boy" alt="" />
		{#if !link}
			<div class="pad form">
				<h1>This link no longer works</h1>
				<p>It has been used or has expired. Ask for a new one.</p>
				<p class="alt"><a href="/signin">Go to sign in</a></p>
			</div>
		{:else}
			<form class="pad form" method="post">
				{#if reset}
					<h1>Choose a new password</h1>
					<p>For the account <strong>{link.username}</strong>. You will be signed out on your other devices.</p>
				{:else}
					<h1>Make your account</h1>
					<p>You were invited to ZeroBeat. This link works once.</p>
				{/if}
				{#if data.signedInAs}
					<p class="problem">
						You are signed in as <strong>{data.signedInAs}</strong>.
						{reset ? 'This link sets the password for a different account' : 'This link makes a new account'}, and using it signs you out
						of this one here.
					</p>
				{/if}
				{#if reset}
					<!-- For a password manager, which pairs the new password with this name. -->
					<input type="text" name="username" autocomplete="username" readonly hidden value={link.username} />
				{:else}
					<label for="u">Username</label>
					<input id="u" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required value={form?.username ?? ''} aria-invalid={errorFor('username') ? 'true' : undefined} aria-describedby="uh" />
					<p class={errorFor('username') ? 'hint bad' : 'hint'} id="uh">{errorFor('username') ?? `${data.rule[0].toUpperCase() + data.rule.slice(1)}. No email is asked for.`}</p>
					<input type="hidden" name="timezone" value={timezone} />
					<input type="hidden" name="kept" value={visitor} />
				{/if}
				<label for="p">{reset ? 'New password' : 'Password'}</label>
				<input id="p" name="password" type="password" autocomplete="new-password" minlength={data.minPassword} required aria-invalid={errorFor('password') ? 'true' : undefined} aria-describedby="ph" />
				<p class={errorFor('password') ? 'hint bad' : 'hint'} id="ph">{errorFor('password') ?? `At least ${data.minPassword} characters.`}</p>
				{#if !reset}
					<label for="g">Daily goal</label>
					<select id="g" name="goal">
						{#each data.goals as minutes (minutes)}<option value={minutes} selected={minutes === goal}>{minutes} minutes</option>{/each}
					</select>
					<p class="hint">A day counts toward your streak when you reach this. It can be changed later.</p>
				{/if}
				<button class="btn solid">{reset ? 'Save and sign in' : 'Make account'}</button>
			</form>
		{/if}
	</section>
</main>
