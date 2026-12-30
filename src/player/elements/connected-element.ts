import type { ReadableAtom } from "nanostores";

type Handlers = {
	[Type in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[Type]) => void;
};

/**
 * Base for the player's custom elements. The router moves or replaces elements on navigation, so
 * they connect and disconnect many times: everything set up here is undone on disconnect.
 */
export abstract class ConnectedElement extends HTMLElement {
	#connection = new AbortController();

	protected abstract connect(): void;

	connectedCallback() {
		this.#connection = new AbortController();
		this.connect();
	}

	disconnectedCallback() {
		this.#connection.abort();
	}

	protected watch<T>(store: ReadableAtom<T>, callback: (value: T) => void) {
		const stop = store.subscribe((value) => callback(value as T));
		this.#connection.signal.addEventListener("abort", stop);
	}

	protected on<Type extends keyof HTMLElementEventMap>(
		target: EventTarget,
		type: Type,
		handler: (event: HTMLElementEventMap[Type]) => void,
	) {
		const { signal } = this.#connection;
		target.addEventListener(type, handler as (event: Event) => void, { signal });
	}

	protected onAll(target: EventTarget, handlers: Handlers) {
		for (const [type, handler] of Object.entries(handlers)) {
			this.on(target, type as keyof HTMLElementEventMap, handler as (event: Event) => void);
		}
	}

	protected find<T extends Element = HTMLElement>(selector: string): T {
		const element = this.querySelector<T>(selector);
		if (!element) throw new Error(`<${this.localName}> has no ${selector}`);
		return element;
	}
}
