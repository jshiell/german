<script lang="ts">
	import { tick } from 'svelte';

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

	let bank: HTMLElement;
	let check: HTMLButtonElement;

	/** A word leaves its place when pressed, so the rest of a double click would hit its neighbour. */
	function repeatsAPress(event: MouseEvent): boolean {
		return event.detail > 1;
	}

	/** Focus goes to the word now in the added one's place, then to Check. */
	async function add(event: MouseEvent, index: number) {
		if (repeatsAPress(event)) return;
		const place = left.indexOf(index);
		picked.push(index);
		await tick();
		const words = bank.querySelectorAll('button');
		(words[Math.min(place, words.length - 1)] ?? check).focus();
	}

	async function takeBack(place: number) {
		const [index] = picked.splice(place, 1);
		await tick();
		bank.querySelectorAll('button')[left.indexOf(index!)]!.focus();
	}

	function capitalise(text: string): string {
		return text.charAt(0).toLocaleUpperCase('de') + text.slice(1);
	}
</script>

<div class="order-words order-sentence" role="group" aria-label="Your sentence">
	{#each picked as index, place (index)}
		<button id="order-tile-{index}" type="button" lang="de" onclick={() => takeBack(place)}>
			{shown[place]}
		</button>
	{/each}
</div>
<div
	bind:this={bank}
	class="order-words"
	role="group"
	aria-label="Words"
	aria-describedby={describedby}
>
	{#each left as index (index)}
		<button type="button" class="secondary" lang="de" onclick={(event) => add(event, index)}>
			{tiles[index]}
		</button>
	{/each}
</div>
<button
	bind:this={check}
	type="button"
	aria-describedby={picked.map((index) => `order-tile-${index}`).join(' ')}
	disabled={left.length > 0}
	onclick={() => onsubmit(shown.join(' '))}
>
	Check
</button>
