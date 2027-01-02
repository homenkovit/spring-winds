import {
	LYRICS_FAILED,
	type LyricsRow,
	loadLyrics,
	parseLyrics,
	rowAt,
	withPauses,
} from "../../lyrics";
import { seek } from "../../player";
import { $active, $time, $track } from "../../store";
import { ConnectedElement } from "../connected-element";
import { reduced } from "../motion";
import { keepScreenOn } from "../screen-lock";
import { glide } from "./glide";
import { pauseDots } from "./markup";

const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
/** A slow device scrolls late. Without any input it was the layout that moved the lyrics. */
const INPUT_TO_SCROLL_MS = 1000;
/** On a Mac it may lie over the content and take no width. */
const SCROLLBAR_WIDTH = 16;

/** The lyrics of the current song. They move with it until the visitor scrolls. */
export class LiveLyrics extends ConnectedElement {
	#open = false;
	#following = true;
	#rows: LyricsRow[] = [];
	#current = -1;
	#inputAt = -Infinity;
	#latestLoad = 0;
	#glide: ReturnType<typeof glide> | undefined;
	/** Where the song has scrolled to. Anywhere else it was the visitor. */
	#ownPlace = 0;

	protected connect() {
		const scroller = this.#scroller;
		const noteInput = () => {
			this.#inputAt = performance.now();
		};
		const noteWheelOrKey = () => {
			noteInput();
			// The next step of the glide would cancel the scroll that these are about to start.
			if (this.#glide?.active) this.#follow(false);
		};
		const passive = { passive: true };
		this.on(
			scroller,
			"wheel",
			({ ctrlKey, deltaX, deltaY }) => {
				if (!ctrlKey && Math.abs(deltaY) > Math.abs(deltaX)) noteWheelOrKey();
			},
			passive,
		);
		this.on(
			scroller,
			"touchmove",
			({ touches, defaultPrevented }) => {
				const isPullingWindow = defaultPrevented;
				if (touches.length === 1 && !isPullingWindow) noteInput();
			},
			passive,
		);
		this.on(scroller, "keydown", ({ key }) => {
			if (SCROLL_KEYS.includes(key)) noteWheelOrKey();
		});
		this.on(scroller, "scroll", () => {
			const isOwn = Math.abs(scroller.scrollTop - this.#ownPlace) < 1;
			const hasInput = performance.now() - this.#inputAt < INPUT_TO_SCROLL_MS;
			if (hasInput && !isOwn) this.#follow(false);
		});
		this.on(scroller, "pointerdown", ({ target, offsetX, pointerType }) => {
			const scrollbar = Math.min(scroller.clientWidth, scroller.offsetWidth - SCROLLBAR_WIDTH);
			const isOnScrollbar = target === scroller && offsetX >= scrollbar;
			if (isOnScrollbar && pointerType === "mouse") this.#follow(false);
		});

		const resized = new ResizeObserver(() => {
			if (this.#open && this.#following && this.#row) this.#scrollToCurrent({ instantly: true });
		});
		resized.observe(scroller);
		this.signal.addEventListener("abort", () => resized.disconnect());

		this.on(this.find("[data-follow]"), "click", () => {
			this.#follow(true);
			this.#scrollToCurrent();
		});
		this.on(this.#text, "click", (event) => this.#jump(event));

		this.watch($track, () => {
			if (this.#open) this.#load();
		});
		this.watch($time, ({ current }) => {
			if (this.#open) this.#moveTo(current);
		});
		this.watch($active, (active) => {
			this.#text.toggleAttribute("data-playing", active);
			this.#keepScreenOn();
		});
		this.signal.addEventListener("abort", () => {
			this.#glide?.stop();
			keepScreenOn(false);
		});
	}

	get #text() {
		return this.find("[data-lyrics]");
	}

	get #scroller() {
		const scroller = this.closest("dialog");
		if (!scroller) throw new Error("<live-lyrics> has nothing to scroll.");
		return scroller;
	}

	open() {
		this.#open = true;
		this.#keepScreenOn();
		this.#load();
	}

	close() {
		this.#open = false;
		this.#glide?.stop();
		this.#keepScreenOn();
	}

	#keepScreenOn() {
		keepScreenOn(this.#open && $active.get());
	}

	async #load() {
		const load = ++this.#latestLoad;
		const track = $track.get();
		this.#show([]);
		if (!track?.lyricsUrl) {
			this.#text.textContent = "There are no lyrics for this song.";
			return;
		}

		const lyrics = await loadLyrics(track.lyricsUrl);
		// The next song may have started in the meantime, or the lyrics were opened again.
		if (load !== this.#latestLoad) return;
		if (lyrics === undefined) this.#text.textContent = LYRICS_FAILED;
		else this.#show(withPauses(parseLyrics(lyrics)), track.language);
	}

	#show(rows: LyricsRow[], language?: string) {
		const text = this.#text;
		this.#rows = rows;
		this.#current = -1;
		this.#follow(true);
		text.toggleAttribute(
			"data-timed",
			rows.some(({ start }) => start !== undefined),
		);
		// The message that there are no lyrics is in English.
		if (language) text.lang = language;
		else text.removeAttribute("lang");
		text.replaceChildren(
			...rows.map((row, index) => {
				const element = document.createElement("p");
				element.textContent = row.text;
				if (row.pauseEnd !== undefined) element.innerHTML = String(pauseDots());
				else if (row.text && row.start !== undefined) element.dataset.line = String(index);
				element.toggleAttribute("data-inserted", row.inserted === true);
				return element;
			}),
		);
		this.#scrollTo(0);
		this.#moveTo($time.get().current, { instantly: true });
	}

	#moveTo(seconds: number, options?: { instantly: boolean }) {
		this.#mark(rowAt(this.#rows, seconds), options);
		this.#fillDots(seconds);
	}

	#fillDots(seconds: number) {
		const row = this.#rows[this.#current];
		if (row?.start === undefined || row.pauseEnd === undefined) return;
		const done = (seconds - row.start) / (row.pauseEnd - row.start);
		this.#row?.style.setProperty("--done", done.toFixed(3));
	}

	#mark(index: number, options?: { instantly: boolean }) {
		if (index === this.#current) return;
		this.#row?.removeAttribute("aria-current");
		this.#current = index;
		this.#row?.setAttribute("aria-current", "true");
		if (this.#following) this.#scrollToCurrent(options);
	}

	get #row() {
		return this.#text.children[this.#current] as HTMLElement | undefined;
	}

	#scrollToCurrent({ instantly } = { instantly: reduced.matches }) {
		this.#glide?.stop();
		if (instantly) {
			this.#scrollTo(this.#placeOfCurrent());
			return;
		}
		this.#glide = glide(
			this.#scroller.scrollTop,
			() => this.#placeOfCurrent(),
			(top) => this.#scrollTo(top),
		);
	}

	#scrollTo(top: number) {
		const scroller = this.#scroller;
		scroller.scrollTop = top;
		this.#ownPlace = scroller.scrollTop;
	}

	/** Where to scroll for the current line to be in the middle, between the strip and the bar. */
	#placeOfCurrent() {
		const row = this.#row?.getBoundingClientRect();
		if (!row) return 0;
		const scroller = this.#scroller;
		const style = getComputedStyle(scroller);
		const above = Number.parseFloat(style.scrollPaddingTop) || 0;
		const below = Number.parseFloat(style.scrollPaddingBottom) || 0;
		const room = scroller.clientHeight - above - below;
		const middle = scroller.getBoundingClientRect().top + above + room / 2;
		const place = scroller.scrollTop + row.top + row.height / 2 - middle;
		return Math.min(Math.max(place, 0), scroller.scrollHeight - scroller.clientHeight);
	}

	#follow(following: boolean) {
		this.#following = following || !this.#canLeave();
		if (!this.#following) this.#glide?.stop();
		if (this.#following) this.#inputAt = -Infinity;
		const button = this.find("[data-follow]");
		// A hidden button loses the focus, and the keys would no longer reach the lyrics.
		if (this.#following && button.matches(":focus")) this.#text.focus({ preventScroll: true });
		button.hidden = this.#following;
	}

	#canLeave() {
		if (!this.#text.hasAttribute("data-timed")) return false;
		const { scrollHeight, clientHeight } = this.#scroller;
		return scrollHeight > clientHeight;
	}

	#jump({ target }: MouseEvent) {
		const line = (target as Element).closest<HTMLElement>("[data-line]");
		const start = this.#rows[Number(line?.dataset.line)]?.start;
		const isSelecting = getSelection()?.isCollapsed === false;
		if (start === undefined || isSelecting) return;
		this.#follow(true);
		seek(start);
		this.#scrollToCurrent();
	}
}

customElements.define("live-lyrics", LiveLyrics);
