import { getCollection } from "astro:content";

export async function allPosts() {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  return posts.toSorted((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export type Post = Awaited<ReturnType<typeof allPosts>>[number];

export async function allProviders() {
  const providers = await getCollection("providers");
  return providers.toSorted((a, b) => a.data.order - b.data.order);
}

export async function allQuestions() {
  const questions = await getCollection("faq");
  return questions.toSorted((a, b) => a.data.order - b.data.order);
}
