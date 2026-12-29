import { homedir } from "node:os";

export function getBaseDir(): string {
  const override = process.env.CLAUDE_MULTI_HOME;
  if (override) return override;
  return homedir();
}
