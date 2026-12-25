<script lang="ts">
	let {
		tiles,
		describedby,
		onsubmit
	}: {
		tiles: string[];
		/** Id of the text being answered. */
		describedby: string;
		onsubmit: (sentence: string) => void;
	} = $props();

	/** Tiles by index, because a word can appear twice. */
	let picked = $state<number[]>([]);

	const left = $derived([...tiles.keys()].filter((index) => !picked.includes(index)));
	const shown = $derived(
		picked.map((index, place) => (place === 0 ? capitalise(tiles[index]!) : tiles[index]!))
	);

	function capitalise(text: string): string {
		return text.charAt(0).toLocaleUpperCase('de') + text.slice(1);
	}
</script>

<div class="order-words order-sentence" role="group" aria-label="Your sentence">
	{#each picked as index, place (index)}
		<button type="button" onclick={() => picked.splice(place, 1)}>{shown[place]}</button>
	{/each}
</div>
<div class="order-words" role="group" aria-label="Words" aria-describedby={describedby}>
	{#each left as index (index)}
		<button type="button" class="secondary" onclick={() => picked.push(index)}>
			{tiles[index]}
		</button>
	{/each}
</div>
<button
	type="button"
	disabled={left.length > 0}
	onclick={() => onsubmit(picked.map((i) => tiles[i]).join(' '))}
>
	Check
</button>
