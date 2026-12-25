/** A word-order sentence as it is compared: without case, punctuation or spare spaces. */
export function normaliseOrder(text: string): string {
	return text
		.normalize('NFC')
		.toLocaleLowerCase('de')
		.replace(/[.,;:!?]/g, ' ')
		.trim()
		.replace(/\s+/g, ' ');
}

/** Whether the words of `sentence` split into `tiles`, using each one exactly once. */
export function canBuild(sentence: string, tiles: readonly string[]): boolean {
	const rest = normaliseOrder(sentence);
	const parts = tiles.map(normaliseOrder);
	const build = (left: string, unused: string[]): boolean => {
		if (unused.length === 0) return left === '';
		return unused.some(
			(tile, i) =>
				(left === tile || left.startsWith(`${tile} `)) &&
				build(left.slice(tile.length + 1), unused.toSpliced(i, 1))
		);
	};
	return build(rest, parts);
}
