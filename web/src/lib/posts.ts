import type { PostItem } from "@hmziqrs/brand-core/vocabulary";
import { readingMinutes } from "@hmziqrs/brand-core/content";
import type { Post } from "#src/lib/content";

export const postPath = (id: string) => `/blog/${id}/`;

export function postItem(post: Post): PostItem {
  return {
    title: post.data.title,
    summary: post.data.description,
    date: post.data.date,
    updated: post.data.updated?.valueOf() === post.data.date.valueOf() ? undefined : post.data.updated,
    minutes: readingMinutes((post.body ?? "").trim().split(/\s+/).length, 220),
    tags: post.data.tags,
    href: postPath(post.id),
  };
}

export function relatedPosts(post: Post, posts: readonly Post[], limit = 3): Post[] {
  const others = posts.filter((other) => other.id !== post.id);
  const tags = new Set(post.data.tags);
  const overlap = (other: Post) => other.data.tags.filter((tag) => tags.has(tag)).length;
  const shared = others.filter((other) => overlap(other) > 0).toSorted((a, b) => overlap(b) - overlap(a));
  return (shared.length > 0 ? shared : others).slice(0, limit);
}

export function tagCounts(posts: readonly Post[]): [string, Post[]][] {
  const tags = new Map<string, Post[]>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      tags.set(tag, [...(tags.get(tag) ?? []), post]);
    }
  }
  return [...tags].toSorted(([a], [b]) => a.localeCompare(b));
}
