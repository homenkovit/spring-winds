export function formatTime(seconds: number): string {
	const whole = Math.max(0, Math.floor(seconds));
	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function summarizeTracks(tracks: { duration: number }[]): string {
	const total = Math.round(tracks.reduce((sum, { duration }) => sum + duration, 0));
	const minutes = Math.floor(total / 60);
	const length = [minutes > 0 && `${minutes} min`, total % 60 > 0 && `${total % 60} sec`];
	const songs = `${tracks.length} ${tracks.length === 1 ? "song" : "songs"}`;
	return `${songs}, ${length.filter(Boolean).join(" ")}`;
}

export const AUDIO_FORMATS = ["mp3", "flac", "wav"] as const;
export type AudioFormat = (typeof AUDIO_FORMATS)[number];
/** The address of the file in each format. */
export type Downloads = Record<AudioFormat, string>;

export interface DownloadFiles {
	artist: string;
	title: string;
	urls: Downloads;
	/** Each file is an archive with a whole release. */
	zip?: boolean;
}

export function downloadName(
	{ artist, title, zip }: Pick<DownloadFiles, "artist" | "title" | "zip">,
	format: AudioFormat,
): string {
	const ending = zip ? ` (${format.toUpperCase()}).zip` : `.${format}`;
	return safeFileName(`${artist} - ${title}${ending}`);
}

export const safeFileName = (name: string) => name.replace(/[\\/:*?"<>|]/g, "_");
