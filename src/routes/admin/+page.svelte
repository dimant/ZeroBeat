<script lang="ts">
	import { enhanced } from '#lib/enhance.ts';
	import { when } from '#lib/lately.ts';
	import { duration } from '#lib/streaks.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const u = $derived(data.usage);
</script>

<svelte:head><title>Admin — ZeroBeat</title></svelte:head>

<main class="admin">
	<h1 class="sr">Admin</h1>
	<div class="live" aria-live="polite">
		{#if form && 'wrong' in form}<p class="sheet pad note" role="alert"><b>{form.wrong}</b></p>{/if}
	</div>

	<section class="sheet pad">
		<h2 class="h3">Usage <span>last 7 days</span></h2>
		<div class="facts plain four">
			<div><b class="num">{u.practised}</b><span>of {u.people} {u.people === 1 ? 'person' : 'people'} practised</span></div>
			<div><b class="num">{duration(u.seconds, true)}</b><span>practised</span></div>
			<div><b class="num">{u.groups}</b><span>Copy mode groups</span></div>
			<div><b class="num">{u.streaks}</b><span>streaks of 7 days or more</span></div>
		</div>
	</section>

	<section class="sheet pad people">
		<h2 class="h3">People <span class="num">{data.people.length}</span></h2>
		<ul class="persons">
			{#each data.people as p (p.id)}
				<li>
					<div class="who-line"><b>{p.username}</b>{#if p.isAdmin}<span>admin</span>{/if}{#if p.unlinked}<span>from before, not signed in since</span>{/if}</div>
					<dl class="num">
						<div><dt>Last practised</dt><dd>{p.lastPractised ? when(p.lastPractised, data.today) : 'Never'}</dd></div>
						<div><dt>Streak</dt><dd>{p.streak}</dd></div>
						<div><dt>Lesson</dt><dd>{p.lesson}</dd></div>
						<div><dt>In all</dt><dd>{duration(p.seconds, true)}</dd></div>
					</dl>
					<details class="acts">
						<summary>Manage<span class="sr"> {p.username}</span></summary>
						{#if !p.isAdmin}
							<form class="del" method="post" action="?/delete" {@attach enhanced()}>
								<input type="hidden" name="id" value={p.id} />
								<label for="del{p.id}">To delete what is kept here for them, type {p.username}</label>
								<div><input id="del{p.id}" name="username" autocomplete="off" autocapitalize="none" spellcheck="false" required /><button class="btn">Delete</button></div>
							</form>
						{:else}
							<p class="hint">An administrator's practice cannot be deleted here.</p>
						{/if}
					</details>
				</li>
			{/each}
		</ul>
	</section>

	<section class="sheet pad invite">
		<h2 class="h3">Letting people in</h2>
		<p class="hint">People sign in with their diman.dev account. They are invited, given the role that lets them in here, locked and given a new password at the sign-in service, not on this page.</p>
		{#if data.peopleUrl}<a class="line" href={data.peopleUrl}>People and roles <span>sign-in service</span></a>{/if}
	</section>
</main>
