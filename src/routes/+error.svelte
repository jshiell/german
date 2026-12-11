<script lang="ts">
	import { page } from '$app/state';
</script>

{#if page.status === 404}
	<h1>Page not found</h1>
{:else}
	<h1>Something went wrong</h1>
{/if}
