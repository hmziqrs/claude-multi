import { chmodSync, existsSync, mkdirSync, readFileSync, unlinkSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { resolve, dirname } from "node:path";
import { execSync } from "node:child_process";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import { detectPackageManager } from "@/util/runtime";

interface WrapperOptions {
  name: string;
  configDir: string;
  binaryPath: string;
}

function quotePosixShell(value: string): string {
  if (value.includes("\0")) {
    throw new ClaudeMultiError(ErrorCode.INVALID_INPUT, "Wrapper path cannot contain NUL bytes");
  }
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function escapeWindowsBatchValue(value: string): string {
  if (/[\0\r\n"]/.test(value)) {
    throw new ClaudeMultiError(
      ErrorCode.INVALID_INPUT,
      "Wrapper path contains characters unsupported in Windows batch scripts",
    );
  }
  return value.replace(/%/g, "%%");
}

function buildWindowsWrapperScript(options: WrapperOptions, claudePath: string): string {
  const safeConfigDir = escapeWindowsBatchValue(options.configDir);
  const safeClaudePath = escapeWindowsBatchValue(claudePath);
  return `@echo off

set "CLAUDE_CONFIG_DIR=${safeConfigDir}"
"${safeClaudePath}" %*
`;
}

function resolveOverride(override: string): string {
  const resolved = resolve(override);
  if (!existsSync(resolved)) {
    throw new ClaudeMultiError(
      ErrorCode.CLAUDE_NOT_FOUND,
      `CLAUDE_MULTI_CLAUDE_PATH points to ${resolved} but that file does not exist`,
    );
  }
  return resolved;
}

function findClaudeOnPath(): string {
  try {
    const command = process.platform === "win32" ? "where claude" : "which claude";
    const claudePath = execSync(command, { encoding: "utf-8" }).trim();
    const candidates = claudePath
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const firstPath =
      process.platform === "win32"
        ? (candidates.find((line) => /\.(?:exe|cmd|bat)$/i.test(line)) ?? candidates[0])
        : candidates[0];
    if (!firstPath) {
      throw new ClaudeMultiError(ErrorCode.CLAUDE_NOT_FOUND, "Could not determine Claude path");
    }
    return firstPath;
  } catch (err) {
    if (err instanceof ClaudeMultiError) throw err;
    throw new ClaudeMultiError(
      ErrorCode.CLAUDE_NOT_FOUND,
      "Claude Code is not installed. Install it from https://code.claude.com/docs/en/setup first.",
      { cause: err },
    );
  }
}

export function getClaudePath(): string {
  const override = process.env.CLAUDE_MULTI_CLAUDE_PATH;
  return override ? resolveOverride(override) : findClaudeOnPath();
}

export function tryGetClaudePath(): string | null {
  try {
    return getClaudePath();
  } catch {
    return null;
  }
}

export function generateWrapperScriptSafe(options: WrapperOptions): string | null {
  const claudePath = tryGetClaudePath();
  if (!claudePath) return null;
  return buildWrapperScript(options, claudePath);
}

export function generateWrapperScript(options: WrapperOptions): string {
  const claudePath = getClaudePath();
  return buildWrapperScript(options, claudePath);
}

export function buildWrapperScript(options: WrapperOptions, claudePath: string): string {
  if (process.platform === "win32" || options.binaryPath.endsWith(".cmd")) {
    return buildWindowsWrapperScript(options, claudePath);
  }
  return `#!/bin/sh
export CLAUDE_CONFIG_DIR=${quotePosixShell(options.configDir)}
exec ${quotePosixShell(claudePath)} "$@"
`;
}

export function generateWindowsWrapperScript(options: WrapperOptions): string {
  const claudePath = getClaudePath();
  return buildWindowsWrapperScript(options, claudePath);
}

const WRAPPER_FIRST_LINE = /^(?:#!\/bin\/sh|#!\/usr\/bin\/env (?:node|bun)|@echo off)\r?\n/;
const WRAPPER_CONFIG_LINE =
  /^(?:export CLAUDE_CONFIG_DIR=|process\.env\.CLAUDE_CONFIG_DIR = |set "CLAUDE_CONFIG_DIR=)/m;

export function isWrapperScript(content: string): boolean {
  return WRAPPER_FIRST_LINE.test(content) && WRAPPER_CONFIG_LINE.test(content);
}

export function extractClaudePathFromWrapper(content: string): string | null {
  if (!isWrapperScript(content)) return null;
  const singleQuotedMatch = content.match(/exec\s+'((?:[^']|'\\'')*)'/);
  if (singleQuotedMatch?.[1] !== undefined) {
    return singleQuotedMatch[1].replace(/'\\''/g, "'");
  }
  const doubleQuotedMatch = content.match(/exec\s+"([^"]+)"/);
  if (doubleQuotedMatch?.[1]) {
    return doubleQuotedMatch[1];
  }
  const cmdMatch = content.match(/"([^"]+)"\s+%\*/);
  if (cmdMatch?.[1]) {
    return cmdMatch[1].replace(/%%/g, "%");
  }
  const nodeMatch = content.match(/spawn\("([^"]+)"/);
  return nodeMatch?.[1] ?? null;
}

function isWrapper(path: string): boolean {
  try {
    return isWrapperScript(readFileSync(path, "utf-8"));
  } catch {
    return false;
  }
}

export async function createWrapper(options: WrapperOptions): Promise<void> {
  const { binaryPath, configDir } = options;
  if (existsSync(binaryPath) && !isWrapper(binaryPath)) {
    throw new ClaudeMultiError(
      ErrorCode.INVALID_INPUT,
      `'${binaryPath}' exists and is not a claude-multi wrapper. Move it or choose another --binary path.`,
    );
  }

  const binDir = dirname(binaryPath);
  if (!existsSync(binDir)) {
    mkdirSync(binDir, { recursive: true });
  }

  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true });
  }

  if (process.platform === "win32") {
    const script = generateWindowsWrapperScript(options);
    await writeFile(binaryPath, script);
  } else {
    const script = generateWrapperScript(options);
    await writeFile(binaryPath, script, { mode: 0o755 });
    chmodSync(binaryPath, 0o755);
  }
}

export function removeWrapper(binaryPath: string): void {
  if (isWrapper(binaryPath)) unlinkSync(binaryPath);
}

function firstNonEmpty(...values: (string | undefined)[]): string | undefined {
  return values.find(Boolean);
}

function windowsPnpmDir(appData: string): string {
  const pnpmHome = process.env.PNPM_HOME;
  if (pnpmHome) return pnpmHome;
  const localAppData = process.env.LOCALAPPDATA;
  return localAppData ? resolve(localAppData, "pnpm") : resolve(appData, "npm");
}

function windowsBinDir(): string {
  const pm = detectPackageManager();
  const home = firstNonEmpty(process.env.USERPROFILE, process.env.HOME) ?? homedir();
  const appData = process.env.APPDATA ?? "";
  const binDirs: Record<typeof pm, string> = {
    bun: resolve(home, ".bun", "bin"),
    npm: resolve(appData, "npm"),
    pnpm: windowsPnpmDir(appData),
  };
  return binDirs[pm];
}

export function getDefaultBinaryPath(name: string): string {
  if (process.platform === "win32") return resolve(windowsBinDir(), `claude-${name}.cmd`);
  const home = firstNonEmpty(process.env.HOME) ?? homedir();
  return resolve(home, ".local", "bin", `claude-${name}`);
}
