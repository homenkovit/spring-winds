import assert from "node:assert/strict";
import { test } from "node:test";
import { html } from "./html.ts";

test("values are escaped, markup is not", () => {
	const title = '"A" & <b>';
	const inner = html`<i>${title}</i>`;
	assert.equal(
		String(html`<p title="${title}">${inner}</p>`),
		'<p title="&quot;A&quot; &amp; &lt;b&gt;"><i>&quot;A&quot; &amp; &lt;b&gt;</i></p>',
	);
});

test("lists are joined, and absent values leave nothing", () => {
	const items = [1, 2].map((item) => html`<li>${item}</li>`);
	const list = html`<ul>${items}${false}${null}</ul>`;
	assert.equal(String(list), "<ul><li>1</li><li>2</li></ul>");
	assert.equal(String(html`${0}`), "0");
});

test("a class that does not exist is an error", () => {
	const styles: Record<string, string> = {};
	assert.throws(() => html`<p class="${styles.typo}"></p>`, /undefined/);
});

test("line breaks next to tags leave no spaces", () => {
	const word = html`<b
		title="x"
	>one</b>`;
	assert.equal(
		String(html`
			<p>
				${word}
			</p>
			<p>two</p>
		`),
		'<p><b title="x" >one</b></p><p>two</p>',
	);
});
