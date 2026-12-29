import type { APIRoute } from "astro";
import { robotsText } from "@hmziqrs/brand-core/i18n/routing";
import { SITE_URL } from "#src/lib/constants";

export const GET: APIRoute = () =>
  new Response(robotsText({ sitemapUrl: `${SITE_URL}/sitemap-index.xml`, ai: "allow" }), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
