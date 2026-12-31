export interface PageCard {
	title: string;
	source: string;
	image?: string;
}

const ENTITIES: Record<string, string> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: "\u00a0",
	ndash: "–",
	mdash: "—",
	lsquo: "‘",
	rsquo: "’",
	ldquo: "“",
	rdquo: "”",
	laquo: "«",
	raquo: "»",
	hellip: "…",
};

/** Browsers read the codes 128 to 159 as windows-1252, where old pages have quotes and dashes. */
const character = (code: number) =>
	code >= 128 && code < 160
		? new TextDecoder("windows-1252").decode(Uint8Array.of(code))
		: String.fromCodePoint(code);

const decode = (text: string) =>
	text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (entity, hex, decimal, name) => {
		if (name) return ENTITIES[name] ?? entity;
		return character(hex ? Number.parseInt(hex, 16) : Number(decimal));
	});

function attribute(tag: string, name: string) {
	const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(
		tag,
	);
	return match && decode(match[1] ?? match[2] ?? match[3]).trim();
}

export function decodePage(bytes: Uint8Array, contentType: string) {
	const declared =
		/charset\s*=\s*["']?([\w-]+)/i.exec(contentType) ??
		/<meta\s[^>]*charset\s*=\s*["']?([\w-]+)/i.exec(new TextDecoder("latin1").decode(bytes));
	return new TextDecoder(declared?.[1]).decode(bytes);
}

/** What the page tells messengers and social networks about itself. */
export function readPage(html: string, url: string): PageCard {
	const about = new Map<string, string>();
	for (const [tag] of html.matchAll(/<meta\s(?:"[^"]*"|'[^']*'|[^>"'])*>/gi)) {
		const name = attribute(tag, "property") ?? attribute(tag, "name");
		const content = attribute(tag, "content");
		if (name && content && !about.has(name)) about.set(name, content);
	}
	const title = about.get("og:title");
	if (!title) throw new Error(`${url} does not say its title.`);

	const image = about.get("og:image");
	return {
		title,
		source: about.get("og:site_name") ?? new URL(url).hostname.replace(/^www\./, ""),
		image: image && new URL(image, url).href,
	};
}

export function addLink(news: string, link: PageCard & { url: string }) {
	const [, fields, rest] = /^---\r?\n([\s\S]*?\n)(---[\s\S]*)$/.exec(news) ?? [];
	if (fields === undefined) throw new Error('The news must start with "---" and a date.');
	if (/^link:/m.test(fields)) throw new Error("The news already has a link.");

	const lines = Object.entries(link)
		.filter(([, value]) => value)
		// A JSON string is a YAML string too, whatever is in it.
		.map(([name, value]) => `  ${name}: ${JSON.stringify(value)}\n`);
	return `---\n${fields}link:\n${lines.join("")}${rest}`;
}
