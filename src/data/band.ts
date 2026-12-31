import { platforms } from "./platforms.ts";

export interface Band {
	name: string;
	/** One or two sentences in English. */
	description?: string;
	city?: string;
	foundedIn?: string;
	/** The band's own pages on other sites. */
	profiles: string[];
}

/** PLACEHOLDER: the description, the city, the year and social networks have to come from the band. */
export const band: Band = {
	name: "Spring Winds",
	profiles: platforms.flatMap(({ href }) => href ?? []),
};
