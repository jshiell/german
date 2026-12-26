/** Crockford's base 32: the digits and the letters but I, L, O and U. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 16;

const randomBytes = (length: number) => crypto.getRandomValues(new Uint8Array(length));

/** A new sync code, of 80 random bits. */
export function newCode(bytes: (length: number) => Uint8Array = randomBytes): string {
	// 32 divides 256, so every character is as likely as any other.
	return Array.from(bytes(LENGTH), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
}

export function formatCode(code: string): string {
	return (code.match(/.{1,4}/g) ?? []).join('-');
}

/** The code in what was typed, or null if it is not one. */
export function readCode(text: string): string | null {
	const code = text.toUpperCase().replace(/[\s-]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1');
	return code.length === LENGTH && [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}
