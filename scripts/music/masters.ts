/** Finds the WAV of each track by the number both names start with. */
export function matchMasters(trackIds: string[], fileNames: string[]): string[] {
	const wavs = fileNames.filter((name) => /\.wav$/i.test(name) && !name.startsWith("."));
	if (trackIds.length === 1 && wavs.length === 1) return wavs;

	const matched = trackIds.map((id) => {
		const own = wavs.filter((name) => leadingNumber(name) === leadingNumber(id));
		if (own.length === 1) return own[0];
		const found = own.length === 0 ? "there is none" : `there are ${own.join(", ")}`;
		throw new Error(`Track "${id}" needs one WAV that starts with its number, but ${found}.`);
	});
	const extra = wavs.filter((name) => !matched.includes(name));
	if (extra.length > 0) throw new Error(`No track has the number of ${extra.join(", ")}.`);
	return matched;
}

const leadingNumber = (name: string) => Number.parseInt(name, 10);
