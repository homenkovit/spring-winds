import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { run } from "./run.ts";

/**
 * With the `tar` of macOS: its `zip` does not mark names as Unicode, and Windows shows other
 * letters instead. Without compression this `tar` makes archives that some programs cannot open.
 */
export async function zip(
	folder: string,
	contents: { name: string; from: string }[],
	output: string,
) {
	const temporary = await mkdtemp(join(tmpdir(), "music-"));
	try {
		await mkdir(join(temporary, folder));
		for (const { name, from } of contents) {
			await symlink(resolve(from), join(temporary, folder, name));
		}
		await run("/usr/bin/tar", [
			...["-c", "-L", "--format", "zip", "--options", "zip:hdrcharset=UTF-8"],
			...["--uid", "0", "--gid", "0"],
			...["-f", resolve(output), "-C", temporary],
			...contents.map(({ name }) => join(folder, name)),
		]);
	} finally {
		await rm(temporary, { recursive: true });
	}
}
