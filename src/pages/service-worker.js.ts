import type { APIRoute } from "astro";
import code from "../offline/service-worker.js?raw";

export const GET: APIRoute = () => new Response(code);
