import type { APIRoute } from "astro";
import { sitemapIndex } from "@hmziqrs/brand-core/i18n/routing";
import { site } from "#brand/site.ts";

export const GET: APIRoute = () =>
  new Response(sitemapIndex(site), { headers: { "content-type": "application/xml; charset=utf-8" } });
