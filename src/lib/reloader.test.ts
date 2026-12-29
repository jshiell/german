import { describe, expect, it } from 'vitest';
import { createReloader } from '#lib/reloader.svelte.ts';

/** A reloader whose loads are finished by hand, in any order. */
function controlled() {
	const loads: { give: (value: string) => void; fail: (cause: Error) => void }[] = [];
	const reloader = createReloader(
		() => new Promise<string>((give, fail) => loads.push({ give, fail }))
	);
	return { loads, reloader };
}

describe('a loader that can run again', () => {
	it('has neither value nor error before a load ends', () => {
		const { reloader } = controlled();

		void reloader.load();

		expect([reloader.value, reloader.error]).toEqual([null, null]);
	});

	it('counts only the later of two loads that overlap', async () => {
		const { loads, reloader } = controlled();
		const first = reloader.load();
		const second = reloader.load();

		loads[1]!.give('later');
		loads[0]!.give('earlier');
		await Promise.all([first, second]);

		expect(reloader.value).toBe('later');
	});

	it('ignores the failure of an overtaken load', async () => {
		const { loads, reloader } = controlled();
		const first = reloader.load();
		const second = reloader.load();

		loads[0]!.fail(new Error('Closed.'));
		await first;
		expect(reloader.error).toBeNull();

		loads[1]!.give('later');
		await second;
		expect(reloader.value).toBe('later');
	});

	it('gives the error of a failed first load, until a load succeeds', async () => {
		const { loads, reloader } = controlled();
		const first = reloader.load();
		loads[0]!.fail(new Error('Closed.'));
		await first;
		expect(reloader.error).toBe('Closed.');

		const second = reloader.load();
		loads[1]!.give('read');
		await second;

		expect([reloader.value, reloader.error]).toEqual(['read', null]);
	});

	it('keeps the last value, with no error, when a reload fails', async () => {
		const { loads, reloader } = controlled();
		const first = reloader.load();
		loads[0]!.give('read');
		await first;

		const second = reloader.load();
		loads[1]!.fail(new Error('Closed.'));
		await second;

		expect([reloader.value, reloader.error]).toEqual(['read', null]);
	});

	it('does not end an overtaken load before the newer value is there', async () => {
		const { loads, reloader } = controlled();
		let seen: string | null | undefined;
		const first = reloader.load().then(() => (seen = reloader.value));
		const second = reloader.load();

		loads[0]!.give('earlier');
		await new Promise((resolve) => setTimeout(resolve));
		loads[1]!.give('later');
		await Promise.all([first, second]);

		expect(seen).toBe('later');
	});
});
