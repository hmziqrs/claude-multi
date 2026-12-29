import { getCollection } from "astro:content";
import { docsSiteFromEntries, type DocsSiteData } from "@hmziqrs/brand-core/docs-reference";
import { GITHUB, SITE_NAME, SITE_URL } from "#src/lib/constants";

const ORDER: [slug: string, section: string | undefined][] = [
  ["", undefined],
  ["getting-started", "Getting Started"],
  ["usage", "Guides"],
  ["how-it-works", "Guides"],
  ["plugins-mcp", "Guides"],
  ["configuration", "Reference"],
  ["environment-variables", "Reference"],
  ["troubleshooting", "Reference"],
];

export const docsSlug = (id: string) => (id === "index" ? "" : id);

export const docsPath = (slug: string) => (slug ? `/docs/${slug}/` : "/docs/");

export async function docsEntries() {
  const entries = await getCollection("docs");
  const rank = (id: string) => {
    const at = ORDER.findIndex(([slug]) => slug === docsSlug(id));
    return at === -1 ? ORDER.length : at;
  };
  return entries.toSorted((a, b) => rank(a.id) - rank(b.id));
}

function addOutsideLinks(menu: DocsSiteData["menu"]): void {
  const guides = menu.find((group) => group.group === "Guides");
  guides?.pages.splice(1, 0, { title: "Providers", href: "/providers/" });
  menu.push({
    group: "Development",
    pages: [{ title: "Contributing", href: `${GITHUB}/blob/master/CONTRIBUTING.md` }],
  });
}

export async function docsSite(): Promise<DocsSiteData> {
  const entries = await docsEntries();
  const site = docsSiteFromEntries(
    entries.map((entry, order) => ({
      id: entry.id,
      locale: "en",
      slugPath: docsSlug(entry.id),
      filePath: `${entry.id}.md`,
      data: {
        title: entry.data.title,
        desc: entry.data.description,
        lede: entry.data.description,
        section: ORDER.find(([slug]) => slug === docsSlug(entry.id))?.[1],
        order,
      },
    })),
    {
      product: SITE_NAME,
      base: SITE_URL,
      github: GITHUB,
      branch: "master",
      contentDir: "web/src/content/docs/docs",
      locales: ["en"],
      trailingSlash: "always",
      docsRoot: "docs",
    },
  );
  addOutsideLinks(site.menu);
  return site;
}
