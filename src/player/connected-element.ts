import type { ReadableAtom } from "nanostores";

/**
 * Base for the player's custom elements. The router moves or replaces elements on navigation, so
 * they connect and disconnect many times: everything set up here is undone on disconnect.
 */
export abstract class ConnectedElement extends HTMLElement {
	#cleanups: (() => void)[] = [];

	protected abstract connect(): void;

	connectedCallback() {
		this.connect();
	}

	disconnectedCallback() {
		for (const cleanup of this.#cleanups) cleanup();
		this.#cleanups = [];
	}

	/** Runs the callback now and on every change. */
	protected watch<T>(store: ReadableAtom<T>, callback: (value: T) => void) {
		this.#cleanups.push(store.subscribe((value) => callback(value as T)));
	}

	protected on(target: EventTarget, type: string, handler: () => void) {
		target.addEventListener(type, handler);
		this.#cleanups.push(() => target.removeEventListener(type, handler));
	}

	protected find<T extends Element = HTMLElement>(selector: string): T {
		const element = this.querySelector<T>(selector);
		if (!element) throw new Error(`<${this.localName}> has no ${selector}`);
		return element;
	}
}
