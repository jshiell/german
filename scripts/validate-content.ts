import { loadContentDir } from '#lib/content/load.ts';

const dirs = process.argv.slice(2);
if (dirs.length === 0) dirs.push('content');

let failed = false;
for (const dir of dirs) {
	const { errors } = loadContentDir(dir, { lint: true });
	for (const error of errors) {
		const where = error.path === '' ? error.file : `${error.file} (${error.path})`;
		console.error(`${dir}: ${where}: ${error.message}`);
	}
	if (errors.length > 0) failed = true;
	else console.log(`${dir}: ok`);
}

process.exitCode = failed ? 1 : 0;
