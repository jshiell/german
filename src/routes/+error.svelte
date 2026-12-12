<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status === 404 ? 'Page not found' : 'Something went wrong'} – German Review</title>
</svelte:head>

{#if page.status === 404}
	<h1>Page not found</h1>
{:else}
	<h1>Something went wrong</h1>
{/if}
