import { tick } from 'svelte';
import type { Action } from 'svelte/action';

/**
 * Svelte action: move keyboard focus to the element when it appears, unless `enabled` is false.
 * Controls here swap in place, so the element the user was on is removed and focus would
 * otherwise fall back to the page body.
 */
export function focusOnMount(node: HTMLElement, enabled: boolean = true) {
	if (enabled) node.focus();
}

/** A button loses focus while disabled: give it back if the request leaves it on screen. */
export const refocusAfter: Action<HTMLButtonElement, boolean> = (node) => ({
	async update(pending) {
		// The button is still disabled until the page is redrawn.
		await tick();
		if (!pending && document.activeElement === document.body) node.focus();
	}
});

/**
 * Window keydown handler: the repeats of a held Enter do nothing. Focus moves to the next
 * control as each one is used, so a repeat would press that one too.
 */
export function ignoreRepeatedEnter(event: KeyboardEvent) {
	if (event.key === 'Enter' && event.repeat) event.preventDefault();
}
