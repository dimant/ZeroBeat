<script lang="ts">
	import { CODE } from './morse/code.ts';
	// A character's dits and dahs, drawn.
	let { char }: { char: string } = $props();
</script>

<span class="code">{#each CODE[char] ?? '' as mark}<i class={mark === '.' ? 'dit' : 'dah'}></i>{/each}</span>
