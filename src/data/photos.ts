import { getCollection } from "astro:content";
import { assembleAlbums } from "./assemble";

export const albums = assembleAlbums(await getCollection("photos"));
