<script lang="ts">
	import '../app.css';
	import Icon from '#lib/Icon.svelte';
	import { course, lesson } from '#lib/morse/lessons.ts';
	import { clockTime, flush, halt, player, track } from '#lib/player.svelte.ts';
	import { restore, shown } from '#lib/settings.svelte.ts';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	onMount(() => {
		restore(data.account?.settings ?? null, data.account?.isNew ?? false);
		track(data.account !== null);
		// A new account does not know where the person is. This browser does: it says so once,
		// and their days roll over at their own midnight from the start.
		if (data.account && !data.account.zoneGiven) {
			const body = new FormData();
			body.set('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone);
			void fetch('/settings?/practice', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } })
				.then(() => invalidateAll())
				.catch(() => {});
		}
	});

	// Today's minutes: what the server said last, while a lesson plays; otherwise what the page was given.
	const today = $derived(data.practice ? Math.floor((player.today ?? data.practice.today) / 60) : 0);
	const share = $derived(data.practice ? Math.min(100, ((player.today ?? data.practice.today) / (data.practice.goal * 60)) * 100) : 0);

	const path = $derived(page.url.pathname);
	const current = (href: string) => ((href === '/' ? path === '/' : path === href || path.startsWith(href + '/')) ? 'page' : undefined);
	const playing = $derived(lesson(shown().lesson)!);
</script>

<svelte:window onpagehide={flush} />
<svelte:document onvisibilitychange={() => document.visibilityState === 'hidden' && flush()} />

<header class="top">
	<a class="brand" href="/"><Icon name="logo" />ZeroBeat</a>
	{#if data.account}
		<form class="who" method="post" action="/auth/logout"><span>{data.account.username}</span><button>Sign out</button></form>
	{:else}
		<!-- Answered by the server, which sends the browser on to the sign-in service. -->
		<a class="who" href="/auth/login?next={encodeURIComponent(path)}" data-sveltekit-reload>Sign in</a>
	{/if}
</header>

{@render children()}

<!-- Practice has its own large control; everywhere else what is playing stays in reach. -->
{#if player.playing && path !== '/'}
	<div class="now">
		{#if data.practice}<div class="meter" role="img" aria-label="{today} of {data.practice.goal} minutes practised today"><i style:width="{share}%"></i></div>{/if}
		<div class="in">
			<span class="n num">{playing.number}</span>
			<span><strong>{playing.title}</strong><span class="num">{course(shown().course)!.title} · playing · {clockTime(player.seconds)}{data.practice ? ` · ${today} of ${data.practice.goal} minutes today` : ''}</span></span>
			<button aria-label="Stop" onclick={halt}><Icon name="stop" /></button>
		</div>
	</div>
{/if}

<nav class="tabs" aria-label="Main">
	<a href="/" aria-current={current('/')}><Icon name="practice" /><span>Practice</span></a>
	<a href="/lessons" aria-current={current('/lessons')}><Icon name="lessons" /><span>Lessons</span></a>
	{#if data.account}<a href="/progress" aria-current={current('/progress')}><Icon name="progress" /><span>Progress</span></a>{/if}
	<a href="/settings" aria-current={current('/settings')}><Icon name="settings" /><span>Settings</span></a>
</nav>
