import { describe, expect, it } from 'vitest';
import { createSavedChoice } from './saved-choice.svelte.ts';

/** A save the test settles by hand, one promise for each call, in order. */
function manualSave() {
	const calls: { value: number; done: () => void; fail: (message: string) => void }[] = [];
	const save = (value: number) =>
		new Promise<void>((resolve, reject) => {
			calls.push({ value, done: resolve, fail: (message) => reject(new Error(message)) });
		});
	/** The nth save asked for, which must have happened. */
	const call = (n: number) => {
		const found = calls[n];
		if (!found) throw new Error(`save ${n} was not asked for`);
		return found;
	};
	return { call, save };
}

function loadedChoice(stored = 1) {
	const { call, save } = manualSave();
	const choice = createSavedChoice(save);
	choice.load(stored);
	return { call, choice };
}

describe('createSavedChoice', () => {
	it('starts with nothing chosen and takes the loaded value', () => {
		const choice = createSavedChoice(manualSave().save);
		expect(choice.value).toBeNull();

		choice.load(1);

		expect(choice.value).toBe(1);
		expect(choice.saved).toBe(false);
		expect(choice.error).toBeNull();
	});

	it('shows the choice before it is saved and reports the save after', async () => {
		const { call, choice } = loadedChoice();

		const chosen = choice.choose(2);

		expect(choice.value).toBe(2);
		expect(choice.saved).toBe(false);
		call(0).done();
		await chosen;
		expect(call(0).value).toBe(2);
		expect(choice.value).toBe(2);
		expect(choice.saved).toBe(true);
	});

	it('returns to the stored value when a save fails', async () => {
		const { call, choice } = loadedChoice();

		const chosen = choice.choose(2);
		call(0).fail('full');
		await chosen;

		expect(choice.value).toBe(1);
		expect(choice.saved).toBe(false);
		expect(choice.error).toBe('full');
	});

	it('keeps a choice made before the load, and returns to the loaded value if it fails', async () => {
		const { call, save } = manualSave();
		const choice = createSavedChoice(save);

		const chosen = choice.choose(2);
		choice.load(1);

		expect(choice.value).toBe(2);
		call(0).fail('full');
		await chosen;
		expect(choice.value).toBe(1);
	});

	it('takes a later save that succeeds after an earlier one failed', async () => {
		const { call, choice } = loadedChoice();

		const first = choice.choose(2);
		const second = choice.choose(3);
		call(0).fail('full');
		await first;
		call(1).done();
		await second;

		expect(choice.value).toBe(3);
		expect(choice.saved).toBe(true);
		expect(choice.error).toBeNull();
	});

	it('returns to an earlier save that succeeded when a later one fails', async () => {
		const { call, choice } = loadedChoice();

		const first = choice.choose(2);
		const second = choice.choose(3);
		call(0).done();
		await first;
		call(1).fail('full');
		await second;

		expect(choice.value).toBe(2);
		expect(choice.saved).toBe(false);
		expect(choice.error).toBe('full');
	});

	it('returns to the stored value when two overlapping saves both fail', async () => {
		const { call, choice } = loadedChoice();

		const first = choice.choose(2);
		const second = choice.choose(3);
		call(0).fail('full');
		await first;
		call(1).fail('still full');
		await second;

		expect(choice.value).toBe(1);
		expect(choice.error).toBe('still full');
	});

	it.each(['done', 'fail'] as const)(
		'clears the status and error when the stored value is replaced after a save is %s',
		async (outcome) => {
			const { call, choice } = loadedChoice();
			const chosen = choice.choose(2);
			if (outcome === 'done') call(0).done();
			else call(0).fail('full');
			await chosen;

			choice.replace(5);

			expect(choice.value).toBe(5);
			expect(choice.saved).toBe(false);
			expect(choice.error).toBeNull();
		}
	);

	it('returns to the replaced value when the next save fails', async () => {
		const { call, choice } = loadedChoice();
		choice.replace(5);

		const chosen = choice.choose(2);
		call(0).fail('full');
		await chosen;

		expect(choice.value).toBe(5);
	});
});
