import type { APIRoute } from "astro";
import { llmsFullText } from "@hmziqrs/brand-core/llms";
import { SITE_NAME } from "#src/lib/constants";
import { contentEntries } from "#src/lib/site-index";

export const GET: APIRoute = async () =>
  new Response(llmsFullText({ name: SITE_NAME }, await contentEntries()), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
