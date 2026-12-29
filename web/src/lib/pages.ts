import { resolve } from "node:path";
import { allPosts, allProviders, type Post } from "#src/lib/content";
import { docsEntries, docsPath, docsSlug } from "#src/lib/docs";
import { getCommitDateForPaths, getContentDate, getLatestCommitDate } from "#src/lib/lastmod";
import { postPath, tagCounts } from "#src/lib/posts";

export type Page = {
  path: string;
  title: string;
  description: string;
  lastmod: string;
  date?: Date;
  listed?: boolean;
};

const LAST_RESORT = "2026-11-03";
const repo = resolve(process.cwd(), "..");
const latestCommit = getLatestCommitDate(repo) ?? LAST_RESORT;

const committed = (...paths: string[]) => getCommitDateForPaths(paths, repo) ?? latestCommit;

const day = (date: Date) => date.toISOString().slice(0, 10);

const newest = (posts: readonly Post[]) =>
  day(new Date(Math.max(...posts.map(({ data }) => (data.updated ?? data.date).valueOf()))));

function sections(posts: readonly Post[]): Page[] {
  return [
    {
      path: "/",
      title: "A separate Claude Code for each provider.",
      description: "claude-multi",
      lastmod: committed("web/src/pages/index.astro", "web/src/components"),
    },
    {
      path: "/about/",
      title: "About claude-multi.",
      description: "Why claude-multi exists and who maintains it.",
      lastmod: committed("web/src/pages/about.astro"),
    },
    { path: "/blog/", title: "The claude-multi blog", description: "Build notes.", lastmod: newest(posts) },
    {
      path: "/changelog/",
      title: "claude-multi changelog for Claude Code.",
      description: "CLI releases, provider templates, fixes and migration notes.",
      lastmod: committed("CHANGELOG.md", "web/src/pages/changelog.astro"),
    },
    {
      path: "/faq/",
      title: "Frequently asked questions.",
      description: "Installation, providers, plugin syncing, MCP servers and troubleshooting.",
      lastmod: committed("web/src/content/faq", "web/src/pages/faq.astro"),
    },
    {
      path: "/providers/",
      title: "Every provider claude-multi supports.",
      description: "Setup, pricing and models.",
      lastmod: committed("web/src/content/providers", "web/src/pages/providers/index.astro"),
    },
  ];
}

function legal(): Page[] {
  return ["Privacy Policy.", "Terms of Use."].map((title, index) => ({
    path: index === 0 ? "/privacy/" : "/terms/",
    title,
    description: "claude-multi",
    lastmod: latestCommit,
    listed: false,
  }));
}

export async function allPages(): Promise<Page[]> {
  const [docs, posts, providers] = await Promise.all([docsEntries(), allPosts(), allProviders()]);
  const tags = tagCounts(posts);
  return [
    ...sections(posts),
    ...docs.map(({ id, data }) => ({
      path: docsPath(docsSlug(id)),
      title: data.title,
      description: data.description,
      lastmod: getContentDate(`web/src/content/docs/docs/${id}.md`, repo) ?? latestCommit,
    })),
    ...posts.map(({ id, data }) => ({
      path: postPath(id),
      title: data.title,
      description: data.description,
      lastmod: day(data.updated ?? data.date),
      date: data.date,
    })),
    ...providers.map(({ id, data }) => ({
      path: `/providers/${id}/`,
      title: data.title,
      description: data.description,
      lastmod: data.updated ? day(data.updated) : latestCommit,
    })),
    { path: "/tags/", title: "Tags", description: "Blog tags.", lastmod: newest(posts) },
    ...tags.map(([tag, tagged]) => ({
      path: `/tags/${tag}/`,
      title: `#${tag}`,
      description: `Posts tagged ${tag}.`,
      lastmod: newest(tagged),
    })),
    ...legal(),
  ];
}
