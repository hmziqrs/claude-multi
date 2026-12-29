export const installCommands = [
  ["bun", "bun add -g claude-multi"],
  ["npm", "npm install -g claude-multi"],
  ["pnpm", "pnpm add -g claude-multi"],
] as const;

export const requirements = ["Node.js 22+ or Bun 1+", "Claude Code installed", "macOS, Linux, Windows"];
