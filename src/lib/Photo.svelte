<script lang="ts">
	// One of the four photographs, in the size the screen needs. The originals are in
	// assets/photos/; the WebP copies in static/img/ are made from them at 960 and 480 pixels.
	let { name, alt = '', sizes = '(min-width: 760px) 50vw, 100vw', lazy = false }: { name: string; alt?: string; sizes?: string; lazy?: boolean } = $props();
</script>

<img class="photo" src="/img/{name}-960.webp" srcset="/img/{name}-480.webp 480w, /img/{name}-960.webp 960w" {sizes} {alt} width="960" height="540" loading={lazy ? 'lazy' : 'eager'} decoding="async" />
