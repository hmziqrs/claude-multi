import { getAvailableProviders } from "@/templates";

const templates = getAvailableProviders();

export const templateCount = templates.length;

export const templateRows = templates.map(({ name, displayName, settings: { env } }) => ({
  name,
  displayName,
  host: new URL(env["ANTHROPIC_BASE_URL"] ?? "").hostname,
  opus: env["ANTHROPIC_DEFAULT_OPUS_MODEL"] ?? "",
  sonnet: env["ANTHROPIC_DEFAULT_SONNET_MODEL"] ?? "",
  fable: env["ANTHROPIC_DEFAULT_FABLE_MODEL"] ?? "",
  haiku: env["ANTHROPIC_DEFAULT_HAIKU_MODEL"] ?? "",
}));
