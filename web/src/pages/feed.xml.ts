import type { APIRoute } from "astro";
import { existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { rssFeed } from "@hmziqrs/brand-core/feed";
import { SITE_URL } from "#src/lib/constants";
import { allPosts, type Post } from "#src/lib/content";
import { postPath } from "#src/lib/posts";

const audioDir = resolve(process.cwd(), "..", "audio");

function enclosure(post: Post) {
  if (!post.data.audio) return undefined;
  const local = join(audioDir, `${post.id}.mp3`);
  return { url: post.data.audio, length: existsSync(local) ? statSync(local).size : 0, type: "audio/mpeg" };
}

export const GET: APIRoute = async () => {
  const posts = await allPosts();
  const latest = posts[0]?.data.updated ?? posts[0]?.data.date;
  const xml = rssFeed(
    {
      title: "claude-multi Blog",
      description:
        "Build notes from working on claude-multi, posts on running multiple Claude Code instances side by side, and the occasional rant about provider plumbing.",
      link: `${SITE_URL}/`,
      language: "en-us",
      lastBuildDate: latest,
      selfUrl: `${SITE_URL}/feed.xml`,
    },
    posts.map((post) => ({
      title: post.data.title,
      link: `${SITE_URL}${postPath(post.id)}`,
      date: post.data.date,
      description: post.data.description,
      content: post.body ?? post.data.description,
      categories: post.data.tags,
      author: "hmziqrs",
      enclosure: enclosure(post),
    })),
  );
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
};
