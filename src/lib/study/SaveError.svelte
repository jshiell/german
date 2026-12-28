<script lang="ts">
	let { message }: { message: string | null } = $props();
</script>

{#if message}
	<p class="save-error" role="alert">Not saved, try again: {message}</p>
{/if}
