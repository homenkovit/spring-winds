import { platforms } from "./platforms.ts";

export interface Band {
	name: string;
	/** For the end of the home page and for search engines. An empty line starts a new paragraph. */
	description: string;
	/** The city the band started in, not where it is now. */
	birthplace: string;
	foundedIn: string;
	/** The band's own pages on other sites. */
	profiles: string[];
}

export const band: Band = {
	name: "Spring Winds",
	description:
		"We're the shoegaze/alternative band originally founded in Saint-Petersburg, Russia in.. 2016, guess, or something around . (^-^)\nBut now we are scattered all over the world.\nSo the band or more precisely, the main part of, now based in Amsterdam, the Netherlands.\n\nMusically we are children of the late 90's and early 00's and love dirty shoegazing/alternative/grunge sound but at the same time love post-rock, dream pop and many other genres and we record our songs like old times with analog pedals, amps, microphones and all of these shitty stuff, that's why we sound the way we do.\n\nIn music we convey our nature of sadly optimists.",
	birthplace: "Saint Petersburg, Russia",
	foundedIn: "2016",
	profiles: [
		...platforms.flatMap(({ href }) => href ?? []),
		"https://www.instagram.com/springwindsband/",
		"https://www.youtube.com/@springwindsband",
		"https://www.facebook.com/springwindsgroup/",
	],
};
