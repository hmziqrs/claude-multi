import { fileURLToPath } from "node:url";

declare const Bun: object | undefined;

type PackageManager = "bun" | "pnpm" | "npm";

export function packageManagerFor(modulePath: string, runsOnBun: boolean): PackageManager {
  const path = modulePath.replaceAll("\\", "/");
  if (path.includes("/install/global/node_modules/")) return "bun";
  if (/\/\.?pnpm\//.test(path)) return "pnpm";
  if (path.includes("/node_modules/")) return "npm";
  return runsOnBun ? "bun" : "npm";
}

export function detectPackageManager(): PackageManager {
  return packageManagerFor(fileURLToPath(import.meta.url), typeof Bun !== "undefined");
}
