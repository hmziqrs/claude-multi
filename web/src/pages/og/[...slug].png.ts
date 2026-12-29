import type { APIRoute, GetStaticPaths } from "astro";
import { ogPathFor } from "@hmziqrs/brand-core/og";
import { ogResponse } from "#src/lib/og";
import { allPages, type Page } from "#src/lib/pages";

export const getStaticPaths = (async () =>
  (await allPages())
    .filter((page) => page.path !== "/")
    .map((page) => ({
      params: {
        slug: ogPathFor(page.path)
          .replace(/^\/og\//, "")
          .replace(/\.png$/, ""),
      },
      props: { page },
    }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ page: Page }> = ({ props }) => ogResponse(props.page);
