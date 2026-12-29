import type { APIRoute } from "astro";
import { localizedSitemap } from "@hmziqrs/brand-core/i18n/routing";
import { SITE_URL } from "#src/lib/constants";
import { allPages } from "#src/lib/pages";

export const GET: APIRoute = async () => {
  const listed = (await allPages()).filter((page) => page.listed !== false);
  const xml = localizedSitemap(
    listed.map(({ path, lastmod }) => ({ path, lastmod })),
    ["en"],
    { url: SITE_URL, trailingSlash: "always" },
  );
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
};
