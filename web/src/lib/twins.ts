import { twinEntries, type TwinEntry } from "@hmziqrs/brand-core/twins";
import { contentEntries } from "#src/lib/site-index";

let cached: Promise<readonly TwinEntry[]> | undefined;

export function siteTwins(): Promise<readonly TwinEntry[]> {
  cached ??= contentEntries().then(twinEntries);
  return cached;
}

const withoutTrailingSlash = (path: string) => path.replace(/\/+$/, "");

export async function twinsFor(pathname: string): Promise<{ md: string; txt: string } | undefined> {
  const twins = await siteTwins();
  const twin = twins.find(({ path }) => withoutTrailingSlash(path) === withoutTrailingSlash(pathname));
  return twin && { md: twin.md, txt: twin.txt };
}

export const twinSlug = (file: string) => file.replace(/^\//, "").replace(/\.(?:md|txt)$/, "");
