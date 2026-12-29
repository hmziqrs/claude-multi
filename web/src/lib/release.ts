import changelog from "@repo/CHANGELOG.md?raw";
import { changelogSummary } from "@hmziqrs/brand-core/changelog";

export { changelog };

export const latestVersion = changelogSummary(changelog).latest?.v;

export const footerStatus = latestVersion ? { label: `v${latestVersion}`, href: "/changelog/" } : undefined;
