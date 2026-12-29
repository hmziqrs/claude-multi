import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { color, readTheme, svgPaint } from "@hmziqrs/brand-core/color";
import { ogCardFor, renderOgPng, type OgCtx, type OgEntryLike } from "@hmziqrs/brand-core/og";
import { Resvg } from "@resvg/resvg-js";
import { site } from "#brand/site.ts";

const require = createRequire(import.meta.url);
const asset = (name: string) => require.resolve(`@hmziqrs/brand-core/${name}`);

const ctx: OgCtx = {
  Resvg,
  fontFiles: [400, 500, 600].map((weight) => asset(`assets/fonts/onest-latin-${weight}-normal.ttf`)),
  color,
  svgPaint,
};

const theme = readTheme(["palette.css", "system.css"].map((file) => readFileSync(asset(file), "utf8")).join("\n")).dark;

export function ogResponse(entry: OgEntryLike | null): Response {
  const png = renderOgPng(ctx, theme, site, ogCardFor(entry, site));
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png" } });
}
