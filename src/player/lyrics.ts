/** `undefined` when they could not be loaded. */
export async function loadLyrics(url: string): Promise<string | undefined> {
	try {
		const response = await fetch(url);
		if (response.ok) return await response.text();
	} catch {
		// The caller tells the visitor.
	}
}

export const LYRICS_FAILED = "The lyrics could not be loaded.";
