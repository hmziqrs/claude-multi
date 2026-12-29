import { breadcrumbList, organization, softwareApplication, webSite } from "@hmziqrs/brand-core/structured-data";
import { site } from "#brand/site.ts";
import { GITHUB, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "#src/lib/constants";

const MIT = "https://opensource.org/licenses/MIT";
const MAINTAINER = { name: "hmziqrs", url: "https://hmziq.rs" };

export function siteJsonLd(): Record<string, unknown>[] {
  return [
    {
      ...softwareApplication({
        ...site.software,
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        author: MAINTAINER,
      }),
      license: MIT,
      codeRepository: GITHUB,
      programmingLanguage: "TypeScript",
      installUrl: site.software?.downloadUrl,
    },
    webSite({ name: SITE_NAME, url: SITE_URL }),
    organization({
      ...MAINTAINER,
      logo: `${SITE_URL}/icon-512.png`,
      sameAs: ["https://github.com/hmziqrs", "https://x.com/hmziqrs"],
    }),
  ];
}

export type Crumb = { name: string; path: string };

export function crumbsJsonLd(trail: readonly Crumb[]): Record<string, unknown> {
  return breadcrumbList(
    [{ name: "Home", path: "/" }, ...trail].map(({ name, path }) => ({ name, url: `${SITE_URL}${path}` })),
  );
}
