<script lang="ts">
	import { retuned } from '#lib/player.svelte.ts';
	import { keep as store, settings } from '#lib/settings.svelte.ts';
	import { DEFAULTS, LIMITS } from '#lib/settings.ts';
	import { enhanced } from '#lib/enhance.ts';
	import type { PageProps } from './$types';
	import type { Sound } from '#lib/audio/player.ts';

	let { data, form }: PageProps = $props();

	/** Keeps the settings and, if a lesson is playing, plays it with them from now on. */
	function keep() {
		store();
		retuned();
	}
	const errorFor = (field: string) => (form && 'field' in form && form.field === field ? form.error : null);

	const FIELDS: { name: keyof Sound; label: string; help: string; slider?: (value: number) => string }[] = [
		{ name: 'wpm', label: 'Words per minute', help: 'Start with the speed you want to reach. Resist lowering it if you cannot copy every character.' },
		{ name: 'farnsworth', label: 'Farnsworth speed', help: 'Spacing between characters. Start at 5 to 7 and raise it until it equals the speed above.' },
		{ name: 'groupSize', label: 'Group size', help: 'Lessons are usually taught at 5 characters a group. Lower it if 5 is too many to hold.' },
		{ name: 'frequency', label: 'Tone frequency', help: 'Usually 700 to 800 hertz. Change it if characters are hard to tell apart.', slider: (v) => `${v} Hz` },
		{ name: 'noise', label: 'Noise', help: 'A noise floor under the code, closer to a real band.', slider: (v) => (v ? `${v}%` : 'Off') }
	];

	/** A cleared or out-of-range number box goes back to something playable when it is left. */
	function settle(name: keyof Sound) {
		const [min, max] = LIMITS[name];
		const value = Number(settings.sound[name]);
		settings.sound[name] = Number.isFinite(value) && value ? Math.min(Math.max(Math.round(value), min), max) : DEFAULTS[name];
		keep();
	}
</script>

<svelte:head><title>Settings — ZeroBeat</title></svelte:head>

<main class="settings">
	<h1 class="sr">Settings</h1>
	<section class="sheet pad">
		<h2 class="h3">Sound</h2>
		{#each FIELDS as f (f.name)}
			<div class="set">
				<label for={f.name}>{f.label}</label>
				{#if f.slider}
					<div>
						<input id={f.name} type="range" min={LIMITS[f.name][0]} max={LIMITS[f.name][1]} bind:value={settings.sound[f.name]} onchange={keep} />
						<output for={f.name} class="num">{f.slider(settings.sound[f.name])}</output>
					</div>
				{:else}
					<input id={f.name} type="number" inputmode="numeric" min={LIMITS[f.name][0]} max={LIMITS[f.name][1]} bind:value={settings.sound[f.name]} onchange={() => settle(f.name)} />
				{/if}
				<small>{f.help}</small>
			</div>
		{/each}
		<p class="hint">{data.account ? 'Kept with your account.' : 'Kept in this browser.'} A change is heard at once if a lesson is playing.</p>
	</section>
	{#if data.account && data.practice}
		<form class="sheet pad" method="post" action="?/practice" {@attach enhanced()}>
			<h2 class="h3">Practice</h2>
			<div class="set">
				<label for="goal">Daily goal</label>
				<select id="goal" name="goal">
					{#each data.goals as minutes (minutes)}<option value={minutes} selected={minutes === data.practice.goal}>{minutes} minutes</option>{/each}
				</select>
				<small>A day counts toward your streak when you reach this. A new goal holds from today on.</small>
			</div>
			<div class="set">
				<label for="timezone">Timezone</label>
				<select id="timezone" name="timezone">
					{#each data.timezones as zone (zone)}<option selected={zone === data.account.timezone}>{zone}</option>{/each}
				</select>
				<small>Your day rolls over at midnight here.</small>
			</div>
			{#if form && 'error' in form && !('field' in form)}<p class="problem" role="alert">{form.error}</p>{/if}
			<div class="save"><button class="btn solid">Save</button>{#if form && 'saved' in form}<span role="status">Saved.</span>{/if}</div>
		</form>
	{/if}
	{#if data.account}
		<section class="sheet pad account">
			<h2 class="h3">Account <span>{data.account.username}</span></h2>
			<details open={!!form && 'field' in form && form.field !== 'delete'}>
				<summary>Change password</summary>
				<form class="form" method="post" action="?/password" {@attach enhanced()}>
					<input type="text" name="username" autocomplete="username" readonly hidden value={data.account.username} />
					<label for="current">Current password</label>
					<input id="current" name="current" type="password" autocomplete="current-password" required aria-invalid={errorFor('current') ? 'true' : undefined} />
					{#if errorFor('current')}<p class="hint bad" role="alert">{errorFor('current')}</p>{/if}
					<label for="password">New password</label>
					<input id="password" name="password" type="password" autocomplete="new-password" minlength={data.minPassword} required aria-invalid={errorFor('password') ? 'true' : undefined} />
					<p class={errorFor('password') ? 'hint bad' : 'hint'}>{errorFor('password') ?? `At least ${data.minPassword} characters.`}</p>
					<label for="confirm">New password again</label>
					<input id="confirm" name="confirm" type="password" autocomplete="new-password" required aria-invalid={errorFor('confirm') ? 'true' : undefined} />
					{#if errorFor('confirm')}<p class="hint bad" role="alert">{errorFor('confirm')}</p>{/if}
					<div class="save"><button class="btn solid">Change password</button></div>
					<p class="hint">You will be signed out on your other devices.</p>
				</form>
			</details>
			{#if form && 'changed' in form}<p class="problem" role="status">Your password is changed.</p>{/if}
			<a class="line" href="/settings/export" download>Export my practice <span>JSON</span></a>
			<details open={!!form && 'field' in form && form.field === 'delete'}>
				<summary>Delete my account</summary>
				<form class="form" method="post" action="?/delete">
					<p>This deletes your account, your minutes, your streak and your Copy mode results, at once. It cannot be undone.</p>
					<label for="gone">Your password</label>
					<input id="gone" name="password" type="password" autocomplete="current-password" required aria-invalid={errorFor('delete') ? 'true' : undefined} />
					{#if errorFor('delete')}<p class="hint bad" role="alert">{errorFor('delete')}</p>{/if}
					<div class="save"><button class="btn">Delete my account</button></div>
				</form>
			</details>
			{#if data.account.isAdmin}<a class="line" href="/admin">Admin</a>{/if}
		</section>
	{/if}
	<section class="sheet pad">
		<h2 class="h3">About</h2>
		<p class="hint">ZeroBeat teaches Morse code by ear. Voice acting by E3OF26S on voicebunny.com.</p>
	</section>
</main>
