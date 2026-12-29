import { errorMessage } from '#lib/error-message.ts';

/** What `read` last gave, for a page that reads it again while open. */
export function createReloader<T>(read: () => Promise<T>) {
	let value = $state.raw<T | null>(null);
	let error = $state<string | null>(null);
	let latest = 0;
	let newest: Promise<void> = Promise.resolve();

	async function run() {
		const mine = ++latest;
		try {
			const next = await read();
			// Not over until the newer read is, so that the caller finds a value no older than asked for.
			if (mine !== latest) return newest;
			value = next;
			error = null;
		} catch (cause) {
			if (mine === latest && value === null) error = errorMessage(cause);
		}
	}

	return {
		get value() {
			return value;
		},
		/** Set only while there is no value to show. */
		get error() {
			return error;
		},
		load() {
			return (newest = run());
		}
	};
}
