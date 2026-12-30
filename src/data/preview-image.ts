import { getImage } from "astro:assets";
import type { CoverImage } from "./assemble";
import { releases } from "./releases";

export interface PreviewImage {
	src: string;
	width: number;
	height: number;
	alt: string;
}

/** What messengers show next to a link. JPEG, because not all of them know WebP. */
export async function previewImage(image: CoverImage, alt: string): Promise<PreviewImage> {
	const width = Math.min(1200, image.width);
	const height = Math.round((image.height * width) / image.width);
	const { src } = await getImage({ src: image as ImageMetadata, width, height, format: "jpg" });
	return { src, width, height, alt };
}

/** PLACEHOLDER: the newest cover, until the band sends a photo for pages without a picture of their own. */
export const defaultPreviewImage = () =>
	previewImage(releases[0].cover, `Cover of ${releases[0].title}`);
