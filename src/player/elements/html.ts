export class Markup {
	readonly #text: string;

	constructor(text: string) {
		this.#text = text;
	}

	toString() {
		return this.#text;
	}
}

type Value = Markup | string | number | false | null | Value[];

export function html(strings: TemplateStringsArray, ...values: Value[]): Markup {
	const text = strings.map((part, index) => {
		// Line breaks next to tags are only for the source: on the page they would show as spaces.
		const markup = part
			.replace(/>\s*\n\s*/g, ">")
			.replace(/\s*\n\s*</g, "<")
			.replace(/\s*\n\s*/g, " ");
		return index < values.length ? markup + render(values[index]) : markup;
	});
	return new Markup(text.join(""));
}

function render(value: Value): string {
	// Most likely a CSS class with a typo in its name, which the types let through.
	if (value === undefined) throw new TypeError("A value in the markup is undefined.");
	if (value === false || value === null) return "";
	if (Array.isArray(value)) return value.map(render).join("");
	if (value instanceof Markup) return value.toString();
	return String(value)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}
