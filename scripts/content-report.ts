import { loadContentDir } from '#lib/content/load.ts';
import { contentReport } from '#lib/content/report.ts';

const dir = process.argv[2] ?? 'content';
const { errors, content } = loadContentDir(dir);

if (errors.length > 0) {
	for (const error of errors) console.error(`${error.file} (${error.path}): ${error.message}`);
	process.exit(1);
}

for (const [level, counts] of Object.entries(contentReport(content))) {
	const status = counts.released ? 'released' : 'not released';
	console.log(
		`${level}  words ${counts.wordsReviewed}/${counts.words} reviewed, ` +
			`verb forms ${counts.formsReviewed}/${counts.forms} reviewed, ` +
			`points ${counts.points}, items ${counts.itemsReviewed}/${counts.items} reviewed, ${status}`
	);
}
