import { getCollection } from "astro:content";
import { assembleNews } from "./assemble";

export const news = assembleNews(await getCollection("news"));
