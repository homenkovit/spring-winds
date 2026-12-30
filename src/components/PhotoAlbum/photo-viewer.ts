import { ConnectedElement } from "../../player/elements/connected-element";
import { pullDown } from "../../player/elements/pull";
import { fly, reducedMotion } from "./fly";

/**
 * The address decides what is open: "#name" is a photo, without it the album is seen. Astro's router
 * handles the clicks on tiles and "back", and this element follows the address.
 */
class PhotoViewer extends ConnectedElement {
	#dialog!: HTMLDialogElement;
	#strip!: HTMLElement;
	#slides: HTMLElement[] = [];
	/** What should be seen. The dialog itself changes a moment later, inside a transition. */
	#shown: HTMLElement | undefined;
	/** Where the arrows are leading while the strip still scrolls. */
	#heading: HTMLElement | undefined;
	#openedFromTile = false;
	#leaving = false;
	#letGo: (() => void) | undefined;

	protected connect() {
		this.#dialog = this.find("dialog");
		this.#strip = this.find("[data-strip]");
		this.#slides = [...this.querySelectorAll<HTMLElement>("[data-photo]")];
		this.#shown = undefined;
		this.#leaving = false;

		this.on(this.find("[data-grid]"), "click", () => {
			this.#openedFromTile = true;
		});
		this.on(window, "popstate", (event) =>
			this.#followAddress({ animate: !event.hasUAVisualTransition }),
		);
		// A new page is connected before the router changes the address.
		this.on(document, "astro:page-load", () => this.#followAddress());
		this.#followAddress();

		this.on(this.find("[data-close]"), "click", () => this.#leave());
		this.on(this.find("[data-previous]"), "click", () => this.#step(-1));
		this.on(this.find("[data-next]"), "click", () => this.#step(1));
		this.on(document, "keydown", (event) => this.#press(event));
		this.on(document, "pointerdown", () => this.toggleAttribute("data-pointer", true));
		// The browser is about to close it: Android's back gesture.
		this.on(this.#dialog, "cancel", (event) => {
			event.preventDefault();
			this.#leave();
		});

		this.#watchStrip();
		this.#pullDown();
	}

	#watchStrip() {
		const seen = new IntersectionObserver(
			(entries) => {
				const slide = entries.findLast(({ isIntersecting }) => isIntersecting)?.target;
				if (!slide || !this.#shown || this.#leaving) return;
				if (slide === this.#heading) this.#heading = undefined;
				if (slide === this.#shown) return;
				this.#show(slide as HTMLElement);
				history.replaceState(history.state, "", `#${this.#shown.dataset.photo}`);
				// While the album is hidden: a pull will show it again, already in the right place.
				this.#showTile(this.#shown);
			},
			{ root: this.#strip, threshold: 0.6 },
		);
		for (const slide of this.#slides) seen.observe(slide);
		// The phone was turned: the same photo is in another place now.
		const resized = new ResizeObserver(() => {
			const slide = this.#heading ?? this.#shown;
			if (slide) this.#scrollTo(slide, "instant");
		});
		resized.observe(this.#strip);
		this.signal.addEventListener("abort", () => {
			seen.disconnect();
			resized.disconnect();
		});

		this.on(this.#strip, "touchstart", () => {
			this.#heading = undefined;
		});
		// The router keeps the zoom of the page before.
		this.#markEnlarged();
		if (visualViewport) this.on(visualViewport, "resize", () => this.#markEnlarged());
	}

	#markEnlarged() {
		this.#strip.toggleAttribute("data-enlarged", (visualViewport?.scale ?? 1) > 1.01);
	}

	#pullDown() {
		const strip = this.#strip;
		const pull = pullDown({
			sheet: strip,
			canPull: () =>
				this.#shown !== undefined && !this.#leaving && !strip.hasAttribute("data-enlarged"),
			close: (letGo) => {
				// "Back" may have closed it while the finger was still down.
				if (!this.#shown) return letGo();
				this.#letGo = letGo;
				this.#leave();
			},
			comeBack: (letGo) => {
				const { translate } = strip.style;
				letGo();
				if (reducedMotion.matches) return;
				strip.animate([{ translate }, { translate: "0 0" }], { duration: 200, easing: "ease-out" });
			},
		});
		this.onAll(strip, pull);
		this.onAll(this.find("[data-close]"), pull);
	}

	#press(event: KeyboardEvent) {
		this.toggleAttribute("data-pointer", false);
		// The player's windows and lists lie over the photo and close first.
		if (!this.#shown || event.defaultPrevented) return;
		if (this.closest("[inert]") || document.querySelector(":popover-open")) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

		if (event.key === "Escape") this.#leave();
		else if ((event.target as Element).closest("input")) return;
		else if (event.key === "ArrowLeft") this.#step(-1);
		else if (event.key === "ArrowRight") this.#step(1);
		else return;
		event.preventDefault();
	}

	#step(by: -1 | 1) {
		const from = this.#heading ?? this.#shown;
		const slide = from && this.#slides[this.#slides.indexOf(from) + by];
		if (!slide) return;
		this.#heading = slide;
		this.#load(slide);
		this.#scrollTo(slide, reducedMotion.matches ? "instant" : "smooth");
	}

	#scrollTo(slide: HTMLElement, behavior: ScrollBehavior) {
		const left = this.#slides.indexOf(slide) * this.#strip.clientWidth;
		this.#strip.scrollTo({ left, behavior });
	}

	#leave() {
		if (!this.#shown || this.#leaving) return;
		this.#leaving = true;
		if (history.state?.openedFromTile) {
			history.back();
			return;
		}
		// Whoever came by a link to the photo would leave the site.
		history.replaceState(history.state, "", location.pathname + location.search);
		this.#followAddress({ animate: true });
	}

	#followAddress({ animate = false } = {}) {
		const name = location.hash.slice(1);
		const slide = this.#slides.find(({ dataset }) => dataset.photo === name);
		const before = this.#shown;
		if (slide === before) return;

		if (!slide) this.#close(animate);
		else if (before) {
			this.#show(slide);
			this.#scrollTo(slide, "instant");
		} else this.#open(slide, animate);
	}

	#open(slide: HTMLElement, animate: boolean) {
		if (this.#openedFromTile) {
			history.replaceState({ ...history.state, openedFromTile: true }, "");
		}
		this.#openedFromTile = false;
		this.#show(slide);
		fly({
			from: this.#tilePicture(slide),
			to: this.#picture(slide),
			motion: "open",
			animate,
			change: () => {
				if (!this.#dialog.open) this.#dialog.show();
				this.#scrollTo(this.#shown ?? slide, "instant");
				// Screen readers skip a text that appears together with the window around it.
				setTimeout(() => this.#announce(), 300);
			},
		});
	}

	#close(animate: boolean) {
		const slide = this.#shown;
		if (!slide) return;
		const letGo = this.#letGo;
		this.#letGo = undefined;
		this.#shown = undefined;
		this.#heading = undefined;
		this.#leaving = false;
		const tile = this.#tilePicture(slide);
		// On "back" the router has just returned the album to where it was left.
		this.#showTile(slide);
		fly({
			from: this.#picture(slide),
			to: tile,
			motion: letGo ? "close pulled" : "close",
			animate,
			change: () => {
				this.#dialog.close();
				this.#announce();
				letGo?.();
				tile.closest("a")?.focus({ preventScroll: true });
			},
		});
	}

	#show(slide: HTMLElement) {
		this.#shown = slide;
		const index = this.#slides.indexOf(slide);
		// The one on the screen first, or on a slow connection it would wait for its neighbours.
		for (const near of [slide, this.#slides[index + 1], this.#slides[index - 1]]) {
			if (near) this.#load(near);
		}
		this.#showArrows(index);
		if (this.#dialog.open) this.#announce();
	}

	#announce() {
		const slide = this.#shown;
		this.find("[data-announcement]").textContent = slide
			? `${this.#picture(slide).alt}, ${this.#slides.indexOf(slide) + 1} of ${this.#slides.length}`
			: "";
	}

	#showArrows(index: number) {
		const previous = this.find("[data-previous]");
		const next = this.find("[data-next]");
		const focused = document.activeElement;
		previous.hidden = index === 0;
		next.hidden = index === this.#slides.length - 1;
		if (focused === previous && previous.hidden) next.focus();
		if (focused === next && next.hidden) previous.focus();
	}

	/** Not left to the browser: Safari may begin only when the photo is already on the screen. */
	#load(slide: HTMLElement) {
		const picture = this.#picture(slide);
		if (picture.loading === "eager") return;
		const { currentSrc } = this.#tilePicture(slide);
		if (currentSrc) picture.style.backgroundImage = `url("${currentSrc}")`;
		picture.loading = "eager";
	}

	#picture(slide: HTMLElement) {
		return slide.querySelector("img") as HTMLImageElement;
	}

	#showTile(slide: HTMLElement) {
		this.#tilePicture(slide).scrollIntoView({ block: "nearest", behavior: "instant" });
	}

	#tilePicture(slide: HTMLElement) {
		return this.find<HTMLImageElement>(`[data-grid] a[href="#${slide.dataset.photo}"] img`);
	}
}

customElements.define("photo-viewer", PhotoViewer);
