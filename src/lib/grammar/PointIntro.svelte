<script lang="ts">
	import { ignoreRepeatedEnter } from '#lib/focus.ts';
	import Explanation from '#lib/grammar/Explanation.svelte';

	let { title, explanation, onstart }: { title: string; explanation: string; onstart: () => void } =
		$props();

	let heading: HTMLHeadingElement;

	/** Focus alone scrolls to the button, which can push the title off a small screen. */
	function showFromTheTitle(button: HTMLButtonElement) {
		heading.scrollIntoView({ block: 'nearest' });
		button.focus({ preventScroll: true });
	}
</script>

<svelte:window onkeydown={ignoreRepeatedEnter} />

<h2 bind:this={heading}>{title}</h2>
<div id="point-intro">
	<Explanation text={explanation} />
</div>
<button type="button" aria-describedby="point-intro" use:showFromTheTitle onclick={onstart}>
	Start
</button>
