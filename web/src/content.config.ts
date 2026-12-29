import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const markdown = (base: string) => glob({ pattern: "**/*.md", base });

export const collections = {
  docs: defineCollection({
    loader: markdown("./src/content/docs/docs"),
    schema: z.object({ title: z.string(), description: z.string() }),
  }),
  blog: defineCollection({
    loader: markdown("./src/content/blog"),
    schema: z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
      audio: z.url().optional(),
    }),
  }),
  faq: defineCollection({
    loader: markdown("./src/content/faq"),
    schema: z.object({
      question: z.string(),
      description: z.string(),
      category: z.string(),
      order: z.number().default(0),
    }),
  }),
  providers: defineCollection({
    loader: markdown("./src/content/providers"),
    schema: z.object({
      title: z.string(),
      description: z.string(),
      updated: z.coerce.date().optional(),
      provider: z.string(),
      tagline: z.string(),
      setupCommand: z.string(),
      useCases: z.array(z.string()),
      pricing: z.string(),
      order: z.number().default(0),
    }),
  }),
};
