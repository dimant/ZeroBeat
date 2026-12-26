<script lang="ts">
	import { goto } from '$app/navigation';
	import { once } from '#lib/audio/player.ts';
	import { ROUND, mark, missed, missedText, percent, tidy } from '#lib/copy.ts';
	import Icon from '#lib/Icon.svelte';
	import { group } from '#lib/morse/courses.ts';
	import { lesson } from '#lib/morse/lessons.ts';
	import { copyBeat, copyBegin, copyEnd, player } from '#lib/player.svelte.ts';
	import { settings, shown } from '#lib/settings.svelte.ts';
	import { onDestroy, tick } from 'svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const on = $derived(lesson(shown().lesson)!);

	type Group = { sent: string; typed: string };
	let stage = $state<'ready' | 'round' | 'done'>('ready');
	let done = $state<Group[]>([]);
	let sent = $state('');
	let typed = $state('');
	let sounding = $state(false);
	let field = $state<HTMLInputElement>();
	let round: number | undefined;
	let playing: { stop: () => void } | undefined;

	const last = $derived(done.at(-1));
	const lastMarks = $derived(last ? mark(last.sent, last.typed) : []);
	const chars = $derived(done.reduce((sum, g) => sum + g.sent.length, 0));
	const correct = $derived(done.reduce((sum, g) => sum + mark(g.sent, g.typed).filter(Boolean).length, 0));
	const wrong = $derived(missedText(missed(done)));
	const today = $derived(Math.floor((player.today ?? data.practice?.today ?? 0) / 60));

	async function hear() {
		playing?.stop();
		sounding = true;
		const sound = once(sent, settings.sound);
		playing = sound;
		await tick();
		field?.focus();
		await sound.done;
		if (playing === sound) sounding = false;
	}

	function next() {
		typed = '';
		sent = group(on.chars, settings.sound.groupSize);
		void hear();
	}

	/** Must come from a tap or key press: it is what lets the browser make sound. */
	function begin() {
		done = [];
		round = undefined;
		stage = 'round';
		copyBegin(on.number);
		next();
	}

	function send() {
		if (stage !== 'round' || !sent) return;
		playing?.stop();
		const result = { sent, typed: tidy(typed) };
		done.push(result);
		if (data.account) {
			const { wpm, farnsworth } = settings.sound;
			void fetch('/copy', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: round, lesson: on.number, wpm, farnsworth, ...result }) })
				.then((r) => (r.ok ? r.json() : null))
				.then((r) => r && (round = r.id))
				.catch(() => {});
		}
		if (done.length >= ROUND) finish();
		else {
			copyBeat();
			next();
		}
	}

	function skip() {
		if (stage === 'round') next();
	}

	function finish() {
		playing?.stop();
		sent = '';
		stage = 'done';
		copyEnd();
	}

	function typing() {
		// A full group sends itself, as the hand would move on to the next.
		if (tidy(typed).length >= sent.length) send();
	}

	onDestroy(() => {
		playing?.stop();
		copyEnd();
	});
</script>

<svelte:head><title>Copy mode — ZeroBeat</title></svelte:head>

<main class="copy">
	<h1 class="crumb"><a href="/" aria-label="Back to Practice"><Icon name="back" /></a>Copy mode</h1>

	{#if stage === 'ready'}
		<section class="sheet pad">
			<p class="step"><span>{on.number} · {on.title}</span><span class="num">{ROUND} groups</span></p>
			<p class="lead">You hear a group of {settings.sound.groupSize} characters and type what you heard. Each character is marked.</p>
			<button class="btn solid" onclick={begin}>Start</button>
			<p class="hint">{data.account ? 'The round counts toward today’s minutes.' : 'Nothing is recorded without an account.'} The lesson and the speed are the ones set for listening.</p>
		</section>
	{:else if stage === 'round'}
		<section class="sheet pad">
			<p class="step"><span>{on.number} · {on.title}</span><span class="num">Group {done.length + 1} of {ROUND}</span></p>
			<div class="meter" role="img" aria-label="{done.length} of {ROUND} groups done"><i style:width="{(done.length / ROUND) * 100}%"></i></div>
			<form onsubmit={(e) => (e.preventDefault(), send())}>
				<label class="lbl" for="typed">{sounding ? 'Listen' : 'Type what you heard'}</label>
				<input id="typed" class="typed" bind:this={field} bind:value={typed} oninput={typing} maxlength={sent.length + 4} autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="send" />
			</form>
			<div class="links"><button class="btn" onclick={hear}>Hear it again</button><button class="btn" onclick={skip}>Skip</button></div>
			<p class="hint">The group sends itself when it is full. Enter sends it early.</p>
			<button class="tl" onclick={finish}>End the round</button>
		</section>
	{:else}
		<section class="sheet pad">
			<p class="kicker">Copy mode · {on.number} · {on.title}</p>
			<p class="big num">{percent(correct, chars)}%</p>
			<p class="lead">{correct} of {chars} characters in {done.length} {done.length === 1 ? 'group' : 'groups'}.{wrong ? ` Missed: ${wrong}.` : chars ? ' Nothing missed.' : ''}</p>
			{#if data.practice}
				<div class="facts">
					<div><b class="num">{today}</b><span>of {data.practice.goal} minutes today</span></div>
					<div><b class="num">{data.practice.streak}</b><span>day streak</span></div>
					<div><b class="num">{done.length}</b><span>groups</span></div>
				</div>
			{/if}
			<div class="links"><button class="btn" onclick={begin}>Another round</button><button class="btn" onclick={() => goto('/')}>Back to Practice</button></div>
		</section>
	{/if}

	<div class="live" aria-live="polite">
		{#if last && stage !== 'ready'}
			<section class="sheet pad">
				<h2 class="h3">Last group <span class="num">{lastMarks.filter(Boolean).length} of {last.sent.length}</span></h2>
				<p class="sr">You typed {[...last.typed].join(' ') || 'nothing'}. It was {[...last.sent].join(' ')}.</p>
				<div class="boxes" aria-hidden="true" style:grid-template-columns="repeat({Math.max(5, last.sent.length)}, 1fr)">
					{#each last.sent as _, i}<span class={lastMarks[i] ? 'ok' : 'bad'}>{last.typed[i] ?? '·'}</span>{/each}
				</div>
				<div class="under" aria-hidden="true" style:grid-template-columns="repeat({Math.max(5, last.sent.length)}, 1fr)">
					{#each last.sent as char, i}<span>{#if !lastMarks[i]}was <b>{char}</b>{/if}</span>{/each}
				</div>
			</section>
			{#if stage === 'round'}
			<section class="sheet pad">
				<h2 class="h3">So far <span class="num">{correct} of {chars} characters · {percent(correct, chars)}%</span></h2>
				<p class="hint">{wrong ? `Missed: ${wrong}.` : 'Nothing missed.'}</p>
			</section>
			{/if}
		{/if}
	</div>
</main>
