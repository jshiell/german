<script lang="ts">
	import { resolve } from '$app/paths';
	import { LEVELS } from '#lib/levels.ts';
</script>

<h1>German Review</h1>

<ul>
	{#each LEVELS as level (level)}
		<li>{level}</li>
	{/each}
</ul>

<p><a href={resolve('/flashcards')}>Flashcards</a></p>
<p><a href={resolve('/grammar')}>Grammar</a></p>
<p><a href={resolve('/settings')}>Settings</a></p>
