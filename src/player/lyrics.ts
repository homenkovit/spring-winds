export interface LyricsLine {
	text: string;
	/** Seconds from the start of the song. */
	start?: number;
	/** Known where a long pause follows. */
	end?: number;
}

export interface LyricsRow extends LyricsLine {
	/** When the voice comes back. Only for a pause. */
	pauseEnd?: number;
	/** The text has no empty line here. */
	inserted?: true;
}

const TIME = String.raw`\[(\d+):([0-5]\d(?:\.\d+)?)\]`;
const LINE = new RegExp(`^${TIME} ?(.*?)(?: ${TIME})?\\s*$`);

const inSeconds = (minutes: string, seconds: string) => Number(minutes) * 60 + Number(seconds);

/**
 * Lines may start with the time they are sung at, as in LRC files, and end with the time the voice
 * stops: `[01:02.5] Words [01:06]`.
 */
export function parseLyrics(source: string): LyricsLine[] {
	return source.split("\n").map((line) => {
		const timed = LINE.exec(line);
		if (!timed) return { text: line };
		const [, minutes, seconds, text, endMinutes, endSeconds] = timed;
		const start = inSeconds(minutes, seconds);
		if (endMinutes === undefined) return { text, start };
		return { text, start, end: inSeconds(endMinutes, endSeconds) };
	});
}

const SHORTEST_PAUSE = 5;

/** A pause takes the place of the empty line after the words, if there is one. */
export function withPauses(lines: LyricsLine[]): LyricsRow[] {
	const nextStart = (from: number) =>
		lines.slice(from).find(({ start }) => start !== undefined)?.start;
	const rows: LyricsRow[] = [];
	const first = nextStart(0);
	if (first !== undefined && first >= SHORTEST_PAUSE) {
		rows.push({ text: "", start: 0, pauseEnd: first, inserted: true });
	}
	for (let index = 0; index < lines.length; index++) {
		const line = lines[index];
		rows.push(line);
		if (line.end === undefined) continue;
		const pauseEnd = nextStart(index + 1);
		if (pauseEnd !== undefined && pauseEnd - line.end < SHORTEST_PAUSE) continue;
		const pause = { text: "", start: line.end, pauseEnd };
		if (lines[index + 1]?.text === "") {
			rows.push(pause);
			index++;
		} else {
			rows.push({ ...pause, inserted: true });
		}
	}
	return rows;
}

export function plainLyrics(source: string): string {
	return parseLyrics(source)
		.map(({ text }) => text)
		.join("\n");
}

/** The browser reports the position about four times a second, so without it lines would be late. */
const LEAD = 0.25;

/** -1 before the first line. */
export function rowAt(rows: LyricsRow[], seconds: number): number {
	return rows.findLastIndex(({ start }) => start !== undefined && start <= seconds + LEAD);
}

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
