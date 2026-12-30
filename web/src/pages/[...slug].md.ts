import type { APIRoute, GetStaticPaths } from "astro";
import type { SiteEntry } from "@hmziqrs/brand-core/site-index";
import { pageMarkdown } from "@hmziqrs/brand-core/twins";
import { site } from "#brand/site.ts";
import { siteTwins, twinSlug } from "#src/lib/twins";

export const getStaticPaths = (async () =>
  (await siteTwins()).map(({ entry, md }) => ({
    params: { slug: twinSlug(md) },
    props: { entry },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ entry: SiteEntry }> = ({ props }) =>
  new Response(pageMarkdown({ site, entry: props.entry }), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
