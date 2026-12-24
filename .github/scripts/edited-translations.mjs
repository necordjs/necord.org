// Collects the translations that were edited in the repository since a commit,
// so that only they are uploaded to Crowdin and newer translations there stay untouched.
//
// Usage: node edited-translations.mjs <since> <output directory>
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [since, output] = process.argv.slice(2);

// Authors of the commits with translations from Crowdin: a squashed pull request and its original commits
const CROWDIN_AUTHORS = ['github-actions[bot]', 'Crowdin Bot'];

const git = (...args) =>
	execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1024 ** 3 })
		.split('\n')
		.filter(Boolean);

const readMessages = (commit, file) =>
	git('ls-tree', '--name-only', commit, file).length
		? JSON.parse(git('show', `${commit}:${file}`).join('\n'))
		: {};

// For each file, the messages that Crowdin had before they were edited in the repository
const edited = new Map();

for (const line of git('log', '--reverse', '--no-merges', '--format=%H %an', `${since}..HEAD`)) {
	const [commit] = line.split(' ', 1);
	const author = line.slice(commit.length + 1);
	const range = [`${commit}^`, commit];

	for (const file of git('diff', '--name-only', ...range, '--', 'i18n/*.json', ':!i18n/en')) {
		const [before, after] = range.map(revision => readMessages(revision, file));
		const originals = edited.get(file) ?? new Map();

		for (const key of Object.keys(after)) {
			if (after[key].message === before[key]?.message) continue;

			if (CROWDIN_AUTHORS.includes(author)) originals.delete(key);
			else if (!originals.has(key)) originals.set(key, before[key]?.message);
		}

		edited.set(file, originals);
	}
}

for (const [file, originals] of edited) {
	const messages = Object.entries(readMessages('HEAD', file)).filter(
		([key, { message }]) => originals.has(key) && originals.get(key) !== message
	);

	if (!messages.length) continue;

	const source = file.replace(/^i18n\/[^/]+/, 'i18n/en');

	mkdirSync(dirname(join(output, file)), { recursive: true });
	writeFileSync(join(output, file), JSON.stringify(Object.fromEntries(messages), null, 2));
	// Crowdin CLI finds the translations by their source file
	cpSync(source, join(output, source));

	console.log(`${file}: ${messages.map(([key]) => key).join(', ')}`);
}
