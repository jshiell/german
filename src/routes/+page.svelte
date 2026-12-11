<script lang="ts">
	import { LEVELS } from '#lib/levels.ts';
</script>

<h1>German Review</h1>

<ul>
	{#each LEVELS as level (level)}
		<li>{level}</li>
	{/each}
</ul>
