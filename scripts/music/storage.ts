import { join } from "node:path";
import { RECORDINGS } from "../../src/data/recordings.ts";
import type { StoredFile } from "./files.ts";
import { run } from "./run.ts";

const SETTINGS = ["R2_ENDPOINT", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"] as const;

export function connectStorage(env: NodeJS.ProcessEnv) {
	const missing = SETTINGS.filter((name) => !env[name]);
	if (missing.length > 0) {
		throw new Error(
			`The storage is not set up: ${missing.join(", ")} must be in .env. To only make the files, add --no-upload.`,
		);
	}
	const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = env;

	const request = (path: string, args: string[]) =>
		run(
			"curl",
			[
				...["--silent", "--show-error", "--retry", "3"],
				...["--aws-sigv4", "aws:amz:auto:s3", "--config", "-"],
				...args,
				`${R2_ENDPOINT}/${R2_BUCKET}/${path}`,
			],
			// Through the input, because other programs can see the arguments.
			{ input: `user = "${R2_ACCESS_KEY_ID}:${R2_SECRET_ACCESS_KEY}"\n` },
		);

	async function has(path: string): Promise<boolean> {
		const status = await request(path, [
			"--head",
			"--output",
			"/dev/null",
			"--write-out",
			"%{http_code}",
		]);
		if (status === "200") return true;
		if (status === "404") return false;
		throw new Error(`The storage answered ${status} when asked about ${path}.`);
	}

	/** A name never gets other contents, so a file that is there needs no second upload. */
	return async function upload({ path, type, saveAs }: StoredFile): Promise<boolean> {
		if (await has(path)) return false;
		const headers = [
			`Content-Type: ${type}`,
			"Cache-Control: public, max-age=31536000, immutable",
			// The sum of a large file would have to be counted before sending it.
			"x-amz-content-sha256: UNSIGNED-PAYLOAD",
		];
		// Browsers ignore the `download` attribute of links to another domain.
		if (saveAs) headers.push(`Content-Disposition: ${attachment(saveAs)}`);
		await request(path, [
			"--fail-with-body",
			...["--upload-file", join(RECORDINGS, path)],
			...headers.flatMap((header) => ["--header", header]),
		]);
		return true;
	};
}

export function attachment(name: string): string {
	const encoded = encodeURIComponent(name).replace(
		/['()*]/g,
		(sign) => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`,
	);
	return `attachment; filename*=UTF-8''${encoded}`;
}
