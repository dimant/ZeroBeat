<script lang="ts">
	import '../app.css';
	import Icon from '#lib/Icon.svelte';
	import { course, lesson } from '#lib/morse/lessons.ts';
	import { clockTime, halt, player } from '#lib/player.svelte.ts';
	import { restore, shown } from '#lib/settings.svelte.ts';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	onMount(() => restore(data.account?.settings ?? null));

	const path = $derived(page.url.pathname);
	const current = (href: string) => ((href === '/' ? path === '/' : path === href || path.startsWith(href + '/')) ? 'page' : undefined);
	const playing = $derived(lesson(shown().lesson)!);
</script>

<header class="top">
	<a class="brand" href="/"><Icon name="logo" />ZeroBeat</a>
	{#if data.account}
		<form class="who" method="post" action="/signout"><span>{data.account.username}</span><button>Sign out</button></form>
	{:else if path !== '/signin'}
		<a class="who" href="/signin">Sign in</a>
	{/if}
</header>

{@render children()}

<!-- Practice has its own large control; everywhere else what is playing stays in reach. -->
{#if player.playing && path !== '/'}
	<div class="now">
		<div class="in">
			<span class="n num">{playing.number}</span>
			<span><strong>{playing.title}</strong><span class="num">{course(shown().course)!.title} · playing · {clockTime(player.seconds)}</span></span>
			<button aria-label="Stop" onclick={halt}><Icon name="stop" /></button>
		</div>
	</div>
{/if}

<nav class="tabs" aria-label="Main">
	<a href="/" aria-current={current('/')}><Icon name="practice" /><span>Practice</span></a>
	<a href="/lessons" aria-current={current('/lessons')}><Icon name="lessons" /><span>Lessons</span></a>
	<a href="/settings" aria-current={current('/settings')}><Icon name="settings" /><span>Settings</span></a>
</nav>
