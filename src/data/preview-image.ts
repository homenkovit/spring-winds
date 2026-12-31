import { getImage } from "astro:assets";
import type { CoverImage } from "./assemble";
import defaultPicture from "./default-preview.jpg";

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

/** For pages without a picture of their own. */
export const defaultPreviewImage = () => previewImage(defaultPicture, "Spring Winds on stage");
