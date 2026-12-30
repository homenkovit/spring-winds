// The lyrics for the player, one file per track. They are not in the catalogue, because every page
// would then carry the text of every song.

import type { APIRoute, GetStaticPaths } from "astro";
import { releases } from "../../data/releases";

export const getStaticPaths = (() =>
	releases
		.flatMap((release) => release.tracks)
		.filter(({ lyrics }) => lyrics !== "")
		.map(({ id, lyrics }) => ({
			params: { id },
			props: { lyrics },
		}))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => new Response(props.lyrics);
