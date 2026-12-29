import type { APIRoute } from "astro";
import { llmsIndex } from "#src/lib/llms";

export const GET: APIRoute = () =>
  new Response(llmsIndex(), { headers: { "content-type": "text/plain; charset=utf-8" } });
