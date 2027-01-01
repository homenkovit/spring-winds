import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** All files in a folder and below it, as paths from that folder. */
export const listFolder = (folder: string) =>
	readdirSync(folder, { recursive: true, withFileTypes: true })
		.filter((entry) => !entry.isDirectory())
		.map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll(sep, "/"));
