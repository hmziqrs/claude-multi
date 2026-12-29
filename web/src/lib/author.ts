import { platformOf } from "@hmziqrs/brand-core/social";
import type { Social } from "@hmziqrs/brand-core/vocabulary";

const AUTHOR_API = "https://blog.hmziq.rs/api/v1/author.json";

type AuthorPayload = {
  author: {
    name: string;
    url: string;
    websites: { main: string };
    socials: { platform: string; url: string }[];
    sameAs: string[];
  };
};

const res = await fetch(AUTHOR_API);
if (!res.ok) {
  throw new Error(`Failed to fetch author info from ${AUTHOR_API}: ${res.status} ${res.statusText}`);
}
const payload = (await res.json()) as AuthorPayload;

const socials: Social[] = payload.author.socials.flatMap(({ platform, url }) => {
  const known = platformOf(platform);
  return known ? [{ platform: known, href: url }] : [];
});

export const author = {
  name: payload.author.name,
  url: payload.author.url,
  sameAs: payload.author.sameAs,
  socials,
};
