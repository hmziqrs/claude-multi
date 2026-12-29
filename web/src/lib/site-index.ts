import type { SiteEntry } from "@hmziqrs/brand-core/site-index";
import { allPosts, allProviders } from "#src/lib/content";
import { docsEntries, docsPath, docsSlug } from "#src/lib/docs";
import { postPath } from "#src/lib/posts";

const locales = ["en"];

export async function contentEntries(): Promise<SiteEntry[]> {
  const [docs, posts, providers] = await Promise.all([docsEntries(), allPosts(), allProviders()]);
  return [
    ...docs.map((entry, order) => ({
      slug: docsSlug(entry.id),
      kind: "docs",
      title: entry.data.title,
      description: entry.data.description,
      path: docsPath(docsSlug(entry.id)),
      locales,
      body: entry.body ?? "",
      order,
    })),
    ...providers.map(({ id, data, body }) => ({
      slug: id,
      kind: "page",
      title: data.title,
      description: data.description,
      path: `/providers/${id}/`,
      locales,
      body: body ?? "",
      updated: data.updated,
      order: data.order,
    })),
    ...posts.map(({ id, data, body }) => ({
      slug: id,
      kind: "post",
      title: data.title,
      description: data.description,
      path: postPath(id),
      locales,
      body: body ?? "",
      date: data.date,
      updated: data.updated,
      tags: data.tags,
    })),
  ];
}
