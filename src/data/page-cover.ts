import { getImage } from "astro:assets";
import type { CatalogRelease } from "../player/catalog";
import type { CoverImage } from "./assemble";

/** The cover on pages and in the player. In WebP it is several times lighter than the original. */
export async function pageCover(image: CoverImage): Promise<CatalogRelease["cover"]> {
	const { src } = await getImage({ src: image as ImageMetadata, format: "webp", quality: 80 });
	return { src, size: image.width };
}
