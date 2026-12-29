import type { APIRoute, GetStaticPaths } from "astro";
import type { SiteEntry } from "@hmziqrs/brand-core/site-index";
import { pageMarkdown, twinEntries } from "@hmziqrs/brand-core/twins";
import { site } from "#brand/site.ts";
import { contentEntries } from "#src/lib/site-index";

export const getStaticPaths = (async () =>
  twinEntries(await contentEntries()).map(({ entry, md }) => ({
    params: { slug: md.replace(/^\//, "").replace(/\.md$/, "") },
    props: { entry },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ entry: SiteEntry }> = ({ props }) =>
  new Response(pageMarkdown({ site, entry: props.entry }), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
