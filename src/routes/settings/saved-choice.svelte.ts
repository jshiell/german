import { errorMessage } from '#lib/error-message.ts';

/** A setting chosen with radios: `value` is what they show, saved through `save`. */
export function createSavedChoice<T>(save: (chosen: T) => Promise<void>) {
	let value = $state<T | null>(null);
	let saved = $state(false);
	let error = $state<string | null>(null);
	// The value in storage, which the radios return to when a save fails.
	let stored: T | null = null;

	return {
		get value() {
			return value;
		},
		get saved() {
			return saved;
		},
		get error() {
			return error;
		},
		async choose(chosen: T) {
			saved = false;
			error = null;
			// Set before the first await, so that going back after a failure reaches the radio.
			value = chosen;
			try {
				await save(chosen);
				// Set again: an earlier choice that failed, or the load, may have moved the radio.
				stored = value = chosen;
				error = null;
				saved = true;
			} catch (cause) {
				value = stored;
				saved = false;
				error = errorMessage(cause);
			}
		},
		/** The stored value as first read; it does not move a choice already made. */
		load(read: T | null) {
			stored = read;
			value ??= read;
		},
		/** Storage was overwritten from elsewhere, say by an import. */
		replace(next: T | null) {
			stored = value = next;
			saved = false;
			error = null;
		}
	};
}
