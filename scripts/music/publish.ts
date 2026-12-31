import { readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { band } from "../../src/data/band.ts";
import { RELEASES, readRelease } from "./content.ts";
import { makeRelease } from "./files.ts";
import { matchMasters } from "./masters.ts";
import { connectStorage } from "./storage.ts";

const USAGE = "Usage: pnpm music <folder with a folder of WAV files per release> [--no-upload]";

async function publish() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		allowNegative: true,
		options: { upload: { type: "boolean", default: true } },
	});
	const [folder] = positionals;
	if (!folder || positionals.length > 1) throw new Error(USAGE);
	const upload = values.upload ? connectStorage(process.env) : undefined;

	const slugs = (await readdir(folder, { withFileTypes: true }))
		.filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
		.map(({ name }) => name);
	if (slugs.length === 0) throw new Error(`There are no folders in ${folder}.\n${USAGE}`);

	for (const slug of slugs) {
		console.log(slug);
		const release = await readRelease(slug);
		const wavs = matchMasters(
			release.tracks.map(({ id }) => id),
			await readdir(join(folder, slug)),
		);
		const { audio, files } = await makeRelease(
			release,
			band.name,
			wavs.map((name) => join(folder, slug, name)),
		);
		if (upload) {
			for (const file of files) {
				if (await upload(file)) console.log(`  uploaded ${file.path}`);
			}
		}
		// Last, so that the site never names a file that is not in the storage.
		const record = upload ? audio : { notUploaded: true, ...audio };
		await writeFile(`${RELEASES}/${slug}/audio.json`, `${JSON.stringify(record, null, "\t")}\n`);
	}
	console.log(
		upload ? "Done." : "Done. Nothing was uploaded: run it without --no-upload before publishing.",
	);
}

publish().catch((error: Error) => {
	console.error(error.message);
	process.exitCode = 1;
});
