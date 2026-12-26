<script lang="ts">
	import { photo } from './assets.ts';
	// One of the four photographs, in the size the screen needs. The originals are in
	// assets/photos/; the WebP copies in src/lib/assets/img/ are made from them at 960 and 480 pixels.
	let { name, alt = '', sizes = '(min-width: 760px) 50vw, 100vw', lazy = false }: { name: string; alt?: string; sizes?: string; lazy?: boolean } = $props();
</script>

<img class="photo" src={photo(name, 960)} srcset="{photo(name, 480)} 480w, {photo(name, 960)} 960w" {sizes} {alt} width="960" height="540" loading={lazy ? 'lazy' : 'eager'} decoding="async" />
