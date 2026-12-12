/**
 * Svelte action: move keyboard focus to the element when it appears, unless `enabled` is false.
 * Controls here swap in place, so the element the user was on is removed and focus would
 * otherwise fall back to the page body.
 */
export function focusOnMount(node: HTMLElement, enabled: boolean = true) {
	if (enabled) node.focus();
}
