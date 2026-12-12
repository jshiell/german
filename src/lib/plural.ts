/** `count` with its noun, adding an s unless there is exactly one. */
export function plural(count: number, noun: string): string {
	return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
