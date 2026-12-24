// Collects the translations that were edited in the repository since a commit,
// so that only they are uploaded to Crowdin and newer translations there stay untouched.
//
// Usage: node edited-translations.mjs <since> <output directory>
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [since, output] = process.argv.slice(2);

// These commits come from Crowdin itself
const CROWDIN_AUTHOR = 'github-actions[bot]';

const git = (...args) =>
	execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1024 ** 3 })
		.split('\n')
		.filter(Boolean);

const readMessages = (commit, file) =>
	git('ls-tree', '--name-only', commit, file).length
		? JSON.parse(git('show', `${commit}:${file}`).join('\n'))
		: {};

const edited = new Map();

for (const line of git('log', '--first-parent', '--format=%H %an', `${since}..HEAD`)) {
	const commit = line.slice(0, line.indexOf(' '));

	if (line.endsWith(` ${CROWDIN_AUTHOR}`)) continue;

	const files = git(
		'diff',
		'--name-only',
		'--no-renames',
		`${commit}^`,
		commit,
		'--',
		'i18n/*.json',
		':!i18n/en'
	);

	for (const file of files) {
		const before = readMessages(`${commit}^`, file);
		const after = readMessages(commit, file);
		const keys = Object.keys(after).filter(key => after[key].message !== before[key]?.message);

		edited.set(file, new Set([...(edited.get(file) ?? []), ...keys]));
	}
}

for (const [file, keys] of edited) {
	const messages = Object.entries(readMessages('HEAD', file)).filter(([key]) => keys.has(key));

	if (!messages.length) continue;

	const source = file.replace(/^i18n\/[^/]+/, 'i18n/en');

	mkdirSync(dirname(join(output, file)), { recursive: true });
	writeFileSync(join(output, file), JSON.stringify(Object.fromEntries(messages), null, 2));
	// Crowdin CLI finds the translations by their source file
	cpSync(source, join(output, source));

	console.log(`${file}: ${messages.map(([key]) => key).join(', ')}`);
}
