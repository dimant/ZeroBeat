<script lang="ts">
	import { enhanced } from '#lib/enhance.ts';
	import { when } from '#lib/lately.ts';
	import { duration } from '#lib/streaks.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const u = $derived(data.usage);
	let copied = $state(false);

	async function copy(link: string) {
		await navigator.clipboard.writeText(link);
		copied = true;
	}
</script>

<svelte:head><title>Admin — ZeroBeat</title></svelte:head>

<main class="admin">
	<h1 class="sr">Admin</h1>
	<div class="live" aria-live="polite">
		{#if form && 'made' in form && form.made}
			<section class="sheet pad invite">
				<h2 class="h3">{form.made.what}</h2>
				<p class="link">{form.made.link}</p>
				<p class="hint">{form.made.life} It is shown this once: pass it on yourself.</p>
				<div class="save"><button class="btn" onclick={() => copy(form.made.link)}>Copy the link</button>{#if copied}<span role="status">Copied.</span>{/if}</div>
			</section>
		{/if}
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
					<div class="who-line"><b>{p.username}</b>{#if p.isAdmin}<span>admin</span>{/if}{#if p.isLocked}<span>locked</span>{/if}</div>
					<dl class="num">
						<div><dt>Last practised</dt><dd>{p.lastPractised ? when(p.lastPractised, data.today) : 'Never'}</dd></div>
						<div><dt>Streak</dt><dd>{p.streak}</dd></div>
						<div><dt>Lesson</dt><dd>{p.lesson}</dd></div>
						<div><dt>In all</dt><dd>{duration(p.seconds, true)}</dd></div>
					</dl>
					<details class="acts">
						<summary>Manage<span class="sr"> {p.username}</span></summary>
						<form method="post" action="?/reset" {@attach enhanced()}><input type="hidden" name="id" value={p.id} /><button class="btn">Make a password reset link</button></form>
						{#if !p.isAdmin}
							<form method="post" action={p.isLocked ? '?/unlock' : '?/lock'} {@attach enhanced()}><input type="hidden" name="id" value={p.id} /><button class="btn">{p.isLocked ? 'Unlock' : 'Lock'} the account</button></form>
							<form class="del" method="post" action="?/delete" {@attach enhanced()}>
								<input type="hidden" name="id" value={p.id} />
								<label for="del{p.id}">To delete the account and its practice, type {p.username}</label>
								<div><input id="del{p.id}" name="username" autocomplete="off" autocapitalize="none" spellcheck="false" required /><button class="btn">Delete</button></div>
							</form>
						{:else}
							<p class="hint">An administrator cannot be locked or deleted here.</p>
						{/if}
					</details>
				</li>
			{/each}
		</ul>
	</section>

	<section class="sheet pad invite">
		<h2 class="h3">Invite somebody</h2>
		<p class="hint">A link that works once and expires in 7 days. No email is sent: pass it on yourself.</p>
		<form class="form" method="post" action="?/invite" {@attach enhanced(() => { copied = false; return ({ update }) => update(); })}>
			<label for="note">Who it is for <span class="opt">optional, only you see it</span></label>
			<input id="note" name="note" maxlength="80" autocomplete="off" />
			<button class="btn solid">Make an invite link</button>
		</form>
		<p class="lbl">Open invites <span class="opt num">{data.invites.length}</span></p>
		{#each data.invites as i (i.id)}
			<form class="open" method="post" action="?/cancel" {@attach enhanced()}>
				<input type="hidden" name="id" value={i.id} />
				<span>{i.note ?? 'No name given'}<small>expires {when(i.expires, data.today)}</small></span>
				<button class="tl">Withdraw</button>
			</form>
		{:else}
			<p class="hint">None.</p>
		{/each}
	</section>
</main>
