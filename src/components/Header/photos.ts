import { getImage } from "astro:assets";
import logoFile from "./logo.png";
// Both are cut from one photo and darkened like in the mockups, or the white menu would be hard to read.
import narrow from "./photo-narrow.jpg";
import wide from "./photo-wide.jpg";

export const narrowPhoto = await getImage({ src: narrow, format: "webp" });
export const widePhoto = await getImage({ src: wide, format: "webp" });
export const logo = await getImage({ src: logoFile, format: "webp" });
