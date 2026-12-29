import type { Config } from "@/config";

export const CONFIG_VERSION = "2.0.0";

export const LEGACY_INSTANCE_VERSION = "0.5";

export function storedSchemaVersion(config: Config): string {
  if (config.version) return config.version;
  return "1.0.0";
}
