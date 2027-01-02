import type { ReadableAtom } from "nanostores";

type Events = HTMLElementEventMap & DocumentEventMap & WindowEventMap;

type Handlers = {
	[Type in keyof Events]?: (event: Events[Type]) => void;
};

/**
 * Base for custom elements, the player's and the photo viewer's. The router moves or replaces
 * elements on navigation, so they connect and disconnect many times: everything set up here is
 * undone on disconnect.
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

	/** For what takes a signal or has to be stopped in its own way. */
	protected get signal() {
		return this.#connection.signal;
	}

	protected watch<T>(store: ReadableAtom<T>, callback: (value: T) => void) {
		const stop = store.subscribe((value) => callback(value as T));
		this.#connection.signal.addEventListener("abort", stop);
	}

	protected on<Type extends keyof Events>(
		target: EventTarget,
		type: Type,
		handler: (event: Events[Type]) => void,
		options?: AddEventListenerOptions,
	) {
		const { signal } = this.#connection;
		target.addEventListener(type, handler as (event: Event) => void, { ...options, signal });
	}

	protected onAll(target: EventTarget, handlers: Handlers) {
		for (const [type, handler] of Object.entries(handlers)) {
			this.on(target, type as keyof Events, handler as (event: Event) => void);
		}
	}

	protected find<T extends Element = HTMLElement>(selector: string): T {
		const element = this.querySelector<T>(selector);
		if (!element) throw new Error(`<${this.localName}> has no ${selector}`);
		return element;
	}
}
