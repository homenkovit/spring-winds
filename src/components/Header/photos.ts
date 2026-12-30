import { getImage } from "astro:assets";
// PLACEHOLDER: both photos are taken from screenshots of the mockups, darkening included.
import narrow from "./photo-narrow.jpg";
import wide from "./photo-wide.jpg";

export const narrowPhoto = await getImage({ src: narrow, format: "webp" });
export const widePhoto = await getImage({ src: wide, format: "webp" });
