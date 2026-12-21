import { describe, expect, it } from 'vitest';
import { agentsPaths } from '#lib/agents-doc.ts';

describe('agentsPaths', () => {
	it('keeps file paths and resolves #lib/', () => {
		const text = [
			'See `study/session.ts`, `#lib/time/day.ts` and `vite.config.ts`.',
			'Not paths: `content/<level>/words/<topic>.json`, `src/**/*.test.ts`,',
			'`Pacific/Apia`, `/grammar/practice`, `~/.npm`, `$app/types`, `mark()`.'
		].join('\n');

		expect(agentsPaths(text)).toEqual([
			'study/session.ts',
			'src/lib/time/day.ts',
			'vite.config.ts'
		]);
	});
});
