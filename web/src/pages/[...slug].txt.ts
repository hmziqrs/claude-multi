import type { APIRoute, GetStaticPaths } from "astro";
import type { SiteEntry } from "@hmziqrs/brand-core/site-index";
import { pageText } from "@hmziqrs/brand-core/twins";
import { site } from "#brand/site.ts";
import { siteTwins, twinSlug } from "#src/lib/twins";

export const getStaticPaths = (async () =>
  (await siteTwins()).map(({ entry, txt }) => ({
    params: { slug: twinSlug(txt) },
    props: { entry },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ entry: SiteEntry }> = ({ props }) =>
  new Response(pageText({ site, entry: props.entry }), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
