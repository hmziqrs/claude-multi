import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  getAvailableProviders,
  getProviderByBaseUrl,
  getProviderTemplate,
  applyProviderTemplate,
  syncProviderEnvToSettings,
  needsProviderTemplateSync,
  getApiKeyPlaceholder,
  providerHasRegions,
  getProviderRegions,
  resolveRegionTemplate,
  detectProvider,
  detectRegionFromBaseUrl,
  LEGACY_ENV_DEFAULTS,
} from "@/templates";

let testDir: string;

describe("Provider detection", () => {
  beforeEach(() => {
    testDir = mkdtempSync(join(tmpdir(), "provider-detect-"));
  });

  afterEach(() => {
    try {
      rmSync(testDir, { recursive: true, force: true });
    } catch {}
  });

  describe("getProviderByBaseUrl", () => {
    test("detects GLM by base URL", () => {
      expect(getProviderByBaseUrl("https://api.z.ai/api/anthropic")).toBe("glm");
    });

    test("detects GLM by base URL with a trailing slash", () => {
      expect(getProviderByBaseUrl("https://api.z.ai/api/anthropic/")).toBe("glm");
    });

    test("GLM template uses GLM-5.4 for main work and GLM-5.3-Flash for background", () => {
      const template = getProviderTemplate("glm")!;
      expect(template.description).toContain("GLM-5.4");
      expect(template.description).toContain("GLM-5.3-Flash");
      expect(template.warning).toBeUndefined();
      const env = template.settings.env;
      expect(env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(env.ANTHROPIC_DEFAULT_OPUS_MODEL).toBe("glm-5.4[1m]");
      expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("glm-5.4[1m]");
      expect(env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("glm-5.4[1m]");
      expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("glm-5.3-flash[1m]");
      expect(env.CLAUDE_CODE_MAX_CONTEXT_TOKENS).toBe("1000000");
      expect(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBe("1000000");
      expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(env.MAX_OUTPUT_TOKENS).toBeUndefined();
      expect(env.ANTHROPIC_SMALL_FAST_MODEL).toBeUndefined();
    });

    test("MiniMax template uses M4 for main work and M3.1 Flash for background", () => {
      const template = getProviderTemplate("minimax")!;
      expect(template.description).toContain("MiniMax-M4");
      expect(template.description).toContain("M3.1-Flash");
      const env = template.settings.env;
      for (const key of [
        "ANTHROPIC_MODEL",
        "ANTHROPIC_DEFAULT_OPUS_MODEL",
        "ANTHROPIC_DEFAULT_SONNET_MODEL",
        "ANTHROPIC_DEFAULT_FABLE_MODEL",
      ]) {
        expect(env[key]).toBe("MiniMax-M4[1m]");
      }
      expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("MiniMax-M3.1-Flash[1m]");
      expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("MiniMax-M3.1-Flash[1m]");
      expect(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBe("524288");
      expect(env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(env.MAX_OUTPUT_TOKENS).toBeUndefined();
    });

    test("MiniMax Highspeed template uses M4-Highspeed for main slots and M3.1 Flash for haiku/subagents", () => {
      const template = getProviderTemplate("minimax-highspeed")!;
      expect(template.displayName).toBe("MiniMax (Highspeed)");
      expect(template.warning).toContain("2x standard M4");
      const env = template.settings.env;
      expect(env.ANTHROPIC_BASE_URL).toBe("https://api.minimax.io/anthropic");
      for (const key of [
        "ANTHROPIC_MODEL",
        "ANTHROPIC_DEFAULT_OPUS_MODEL",
        "ANTHROPIC_DEFAULT_SONNET_MODEL",
        "ANTHROPIC_DEFAULT_FABLE_MODEL",
      ]) {
        expect(env[key]).toBe("MiniMax-M4-Highspeed[1m]");
      }
      expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("MiniMax-M3.1-Flash[1m]");
      expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("MiniMax-M3.1-Flash[1m]");
      expect(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBe("524288");
      expect(env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(env.MAX_OUTPUT_TOKENS).toBeUndefined();
    });

    test("DeepSeek template uses V4.1 Flash as the default", () => {
      const env = getProviderTemplate("deepseek")!.settings.env;
      expect(env.ANTHROPIC_MODEL).toBe("deepseek-flash[1m]");
      expect(env.ANTHROPIC_DEFAULT_OPUS_MODEL).toBe("deepseek-flash[1m]");
      expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("deepseek-flash[1m]");
      expect(env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("deepseek-flash[1m]");
      expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("deepseek-flash");
      expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("deepseek-flash");
      expect(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBe("786432");
      expect(env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(env.MAX_OUTPUT_TOKENS).toBeUndefined();
    });

    test("MiMo templates use the V2.6 Pro and Flash models", () => {
      for (const name of ["mimo", "mimo-token"]) {
        const env = getProviderTemplate(name)!.settings.env;
        expect(env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro[1m]");
        expect(env.ANTHROPIC_DEFAULT_OPUS_MODEL).toBe("mimo-v2.6-pro[1m]");
        expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("mimo-v2.6-pro[1m]");
        expect(env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("mimo-v2.6-pro[1m]");
        expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("mimo-v2.6-flash[1m]");
        expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("mimo-v2.6-flash[1m]");
        expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
        expect(env.MAX_OUTPUT_TOKENS).toBeUndefined();
      }
    });

    test("MiMo ultraspeed templates use V2.6-Pro-Ultraspeed for main work and Flash for background", () => {
      for (const name of ["mimo-ultraspeed", "mimo-token-ultraspeed"]) {
        const template = getProviderTemplate(name)!;
        expect(template.warning).toBeTruthy();
        const env = template.settings.env;
        expect(env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro-ultraspeed[1m]");
        expect(env.ANTHROPIC_DEFAULT_OPUS_MODEL).toBe("mimo-v2.6-pro-ultraspeed[1m]");
        expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("mimo-v2.6-pro-ultraspeed[1m]");
        expect(env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("mimo-v2.6-pro-ultraspeed[1m]");
        expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("mimo-v2.6-flash[1m]");
        expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("mimo-v2.6-flash[1m]");
        expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
        expect(env.MAX_OUTPUT_TOKENS).toBeUndefined();
      }

      expect(getProviderTemplate("mimo-ultraspeed")!.settings.env.ANTHROPIC_BASE_URL).toBe(
        "https://api.xiaomimimo.com/anthropic",
      );
      expect(getProviderTemplate("mimo-token-ultraspeed")!.settings.env.ANTHROPIC_BASE_URL).toBe(
        "https://token-plan-cn.xiaomimimo.com/anthropic",
      );
      expect(getApiKeyPlaceholder("mimo-token-ultraspeed")).toBe("tp-...");
      expect(getApiKeyPlaceholder("mimo-token")).toBe("tp-...");
      expect(getApiKeyPlaceholder("qwen-coding")).toBe("sk-sp-...");
      expect(providerHasRegions("mimo-token-ultraspeed")).toBe(true);
      expect(providerHasRegions("mimo-ultraspeed")).toBe(false);
    });

    test("mimo-token-ultraspeed resolves regional endpoints and preserves warning", () => {
      const regions = getProviderRegions("mimo-token-ultraspeed");
      expect(regions).toBeDefined();
      expect(Object.keys(regions!)).toEqual(["cn", "sgp", "ams"]);

      const base = getProviderTemplate("mimo-token-ultraspeed")!;
      const sgp = resolveRegionTemplate(base, "sgp");
      expect(sgp.settings.env.ANTHROPIC_BASE_URL).toBe(
        "https://token-plan-sgp.xiaomimimo.com/anthropic",
      );
      expect(sgp.settings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro-ultraspeed[1m]");
      expect(sgp.warning).toBe(base.warning);

      const ams = resolveRegionTemplate(base, "ams");
      expect(ams.settings.env.ANTHROPIC_BASE_URL).toBe(
        "https://token-plan-ams.xiaomimimo.com/anthropic",
      );

      expect(() => resolveRegionTemplate(base, "unknown")).toThrow(
        "Unknown region 'unknown' for mimo-token-ultraspeed",
      );
    });

    test("Kimi template uses K3.1 Pro at standard speed for every slot", () => {
      const env = getProviderTemplate("kimi")!.settings.env;
      for (const key of [
        "ANTHROPIC_MODEL",
        "ANTHROPIC_DEFAULT_OPUS_MODEL",
        "ANTHROPIC_DEFAULT_SONNET_MODEL",
        "ANTHROPIC_DEFAULT_FABLE_MODEL",
        "ANTHROPIC_DEFAULT_HAIKU_MODEL",
        "CLAUDE_CODE_SUBAGENT_MODEL",
      ]) {
        expect(env[key]).toBe("kimi-k3.1-pro[1m]");
      }
      expect(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBe("1000000");
      expect(env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(env.MAX_OUTPUT_TOKENS).toBeUndefined();
    });

    test("Kimi Highspeed template uses K3.1 Pro Highspeed for main slots and standard for haiku/subagents", () => {
      const template = getProviderTemplate("kimi-highspeed")!;
      expect(template.displayName).toBe("Moonshot Kimi (Highspeed)");
      expect(template.warning).toContain("2x standard K3.1 Pro");
      const env = template.settings.env;
      expect(env.ANTHROPIC_BASE_URL).toBe("https://api.moonshot.ai/anthropic");
      for (const key of [
        "ANTHROPIC_MODEL",
        "ANTHROPIC_DEFAULT_OPUS_MODEL",
        "ANTHROPIC_DEFAULT_SONNET_MODEL",
        "ANTHROPIC_DEFAULT_FABLE_MODEL",
      ]) {
        expect(env[key]).toBe("kimi-k3.1-pro-highspeed[1m]");
      }
      expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("kimi-k3.1-pro[1m]");
      expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("kimi-k3.1-pro[1m]");
      expect(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBe("1000000");
      expect(env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(env.MAX_THINKING_TOKENS).toBe("16000");
    });

    test("Qwen templates use Qwen4-Max, Qwen3.7-Plus, and Qwen3.8-Flash", () => {
      const template = getProviderTemplate("qwen")!;
      expect(template.description).toContain("Qwen4-Max");
      expect(template.description).toContain("Qwen3.7-Plus");
      expect(template.description).toContain("Qwen3.8-Flash");
      const env = template.settings.env;
      expect(env.ANTHROPIC_MODEL).toBe("qwen4-max");
      expect(env.ANTHROPIC_DEFAULT_OPUS_MODEL).toBe("qwen4-max");
      expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("qwen3.7-plus");
      expect(env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("qwen4-max");
      expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("qwen3.8-flash");
      expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("qwen3.8-flash");
      expect(env.CLAUDE_CODE_MAX_CONTEXT_TOKENS).toBe("983616");
      expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBeUndefined();

      const coding = getProviderTemplate("qwen-coding")!.settings.env;
      for (const key of [
        "ANTHROPIC_MODEL",
        "ANTHROPIC_DEFAULT_OPUS_MODEL",
        "ANTHROPIC_DEFAULT_SONNET_MODEL",
        "ANTHROPIC_DEFAULT_FABLE_MODEL",
        "ANTHROPIC_DEFAULT_HAIKU_MODEL",
        "CLAUDE_CODE_SUBAGENT_MODEL",
      ]) {
        expect(coding[key]).toBe("qwen3.7-plus");
      }
      expect(coding.CLAUDE_CODE_MAX_CONTEXT_TOKENS).toBe("983616");
      expect(coding.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
    });

    test("every template maps the Fable alias and enables effort only where configured", () => {
      const effortProviders = new Set([
        "glm",
        "minimax",
        "minimax-highspeed",
        "deepseek",
        "kimi",
        "kimi-highspeed",
        "kimi-code",
      ]);
      const warningProviders = new Set([
        "minimax-highspeed",
        "kimi-highspeed",
        "mimo-ultraspeed",
        "mimo-token-ultraspeed",
      ]);
      for (const template of getAvailableProviders()) {
        const env = template.settings.env;
        expect(env.ANTHROPIC_DEFAULT_FABLE_MODEL, template.name).toBe(
          template.name === "openrouter"
            ? "~anthropic/claude-fable-latest[1m]"
            : env.ANTHROPIC_MODEL,
        );
        expect(env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT, template.name).toBe(
          effortProviders.has(template.name) ? "1" : undefined,
        );
        if (warningProviders.has(template.name)) {
          expect(template.warning, template.name).toBeTruthy();
        } else {
          expect(template.warning, template.name).toBeUndefined();
        }
      }
    });

    test("new plans resolve their provider from the base URL alone", () => {
      for (const name of [
        "qwen-token",
        "kimi-code",
        "stepfun",
        "byteplus",
        "opencode-go",
        "openrouter",
        "ollama-cloud",
        "longcat",
      ]) {
        const url = getProviderTemplate(name)!.settings.env.ANTHROPIC_BASE_URL!;
        const bare = url.replace(/\/$/, "");
        expect(getProviderByBaseUrl(bare)).toBe(name);
        expect(getProviderByBaseUrl(`${bare}/`)).toBe(name);
      }
    });

    test("kimi-code stores its key in ANTHROPIC_API_KEY and keeps it across sync", () => {
      const template = getProviderTemplate("kimi-code")!;
      const applied = applyProviderTemplate(template, "test-key") as {
        env: Record<string, string>;
      };
      expect(applied.env.ANTHROPIC_API_KEY).toBe("test-key");
      expect(applied.env.ANTHROPIC_AUTH_TOKEN).toBeUndefined();

      const settingsFile = join(testDir, "settings.json");
      writeFileSync(
        settingsFile,
        JSON.stringify({ ...applied, env: { ...applied.env, ANTHROPIC_MODEL: "k3" } }),
      );
      expect(needsProviderTemplateSync(testDir)).toBe(true);
      syncProviderEnvToSettings(testDir);

      const synced = JSON.parse(readFileSync(settingsFile, "utf-8")) as {
        env: Record<string, string>;
      };
      expect(synced.env.ANTHROPIC_MODEL).toBe("k3.1-pro");
      expect(synced.env.ANTHROPIC_API_KEY).toBe("test-key");
      expect(needsProviderTemplateSync(testDir)).toBe(false);
    });

    test("kimi-code keeps a user's 1M context override across sync", () => {
      const applied = applyProviderTemplate(getProviderTemplate("kimi-code")!, "test-key") as {
        env: Record<string, string>;
      };
      const settingsFile = join(testDir, "settings.json");
      writeFileSync(
        settingsFile,
        JSON.stringify({
          ...applied,
          env: {
            ...applied.env,
            CLAUDE_CODE_MAX_CONTEXT_TOKENS: "1048576",
            CLAUDE_CODE_AUTO_COMPACT_WINDOW: "1000000",
          },
        }),
      );
      syncProviderEnvToSettings(testDir, { tunablePolicy: "overwrite-legacy-defaults" });
      const synced = JSON.parse(readFileSync(settingsFile, "utf-8")) as {
        env: Record<string, string>;
      };
      expect(synced.env.CLAUDE_CODE_MAX_CONTEXT_TOKENS).toBe("1048576");
      expect(synced.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBe("1000000");
    });

    test("openrouter clears ANTHROPIC_API_KEY and authenticates with the token", () => {
      const applied = applyProviderTemplate(getProviderTemplate("openrouter")!, "test-key") as {
        env: Record<string, string>;
      };
      expect(applied.env.ANTHROPIC_API_KEY).toBe("");
      expect(applied.env.ANTHROPIC_AUTH_TOKEN).toBe("test-key");
    });

    test("LEGACY_ENV_DEFAULTS pins the stale defaults the migrations upgrade", () => {
      expect(LEGACY_ENV_DEFAULTS.glm?.MAX_OUTPUT_TOKENS).toContain("64000");
      expect(LEGACY_ENV_DEFAULTS.glm?.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toContain("131072");
      expect(LEGACY_ENV_DEFAULTS.glm?.CLAUDE_AUTOCOMPACT_PCT_OVERRIDE).toContain("75");
      expect(LEGACY_ENV_DEFAULTS.glm?.CLAUDE_CODE_EFFORT_LEVEL).toContain("high");
      expect(LEGACY_ENV_DEFAULTS.minimax?.MAX_OUTPUT_TOKENS).toContain("64000");
      expect(LEGACY_ENV_DEFAULTS.minimax?.MAX_OUTPUT_TOKENS).toContain("512000");
      expect(LEGACY_ENV_DEFAULTS.deepseek?.MAX_OUTPUT_TOKENS).toContain("128000");
      expect(LEGACY_ENV_DEFAULTS.deepseek?.MAX_OUTPUT_TOKENS).toContain("384000");
      expect(LEGACY_ENV_DEFAULTS["mimo-token-ultraspeed"]?.MAX_OUTPUT_TOKENS).toContain("128000");
      expect(LEGACY_ENV_DEFAULTS.kimi?.MAX_OUTPUT_TOKENS).toContain("65536");
      expect(LEGACY_ENV_DEFAULTS.kimi?.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toContain("262144");
      expect(LEGACY_ENV_DEFAULTS.qwen?.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toContain("131072");
    });

    test("detects MiniMax by base URL", () => {
      expect(getProviderByBaseUrl("https://api.minimax.io/anthropic")).toBe("minimax");
    });

    test("detects DeepSeek by base URL", () => {
      expect(getProviderByBaseUrl("https://api.deepseek.com/anthropic")).toBe("deepseek");
    });

    test("detects MiMo by base URL", () => {
      expect(getProviderByBaseUrl("https://api.xiaomimimo.com/anthropic")).toBe("mimo");
    });

    test("detects MiMo Token Plan CN region", () => {
      expect(getProviderByBaseUrl("https://token-plan-cn.xiaomimimo.com/anthropic")).toBe(
        "mimo-token",
      );
    });

    test("detects MiMo Token Plan SGP region", () => {
      expect(getProviderByBaseUrl("https://token-plan-sgp.xiaomimimo.com/anthropic")).toBe(
        "mimo-token",
      );
    });

    test("detects MiMo Token Plan AMS region", () => {
      expect(getProviderByBaseUrl("https://token-plan-ams.xiaomimimo.com/anthropic")).toBe(
        "mimo-token",
      );
    });

    test("detects Kimi by base URL", () => {
      expect(getProviderByBaseUrl("https://api.moonshot.ai/anthropic")).toBe("kimi");
    });

    test("detects Qwen by base URL", () => {
      expect(getProviderByBaseUrl("https://dashscope-intl.aliyuncs.com/apps/anthropic")).toBe(
        "qwen",
      );
    });

    test("detects Qwen Coding Plan by base URL", () => {
      expect(
        getProviderByBaseUrl("https://coding-intl.dashscope.aliyuncs.com/apps/anthropic"),
      ).toBe("qwen-coding");
    });

    test("returns null for unrecognized URL", () => {
      expect(getProviderByBaseUrl("https://api.unknown.com/anthropic")).toBeNull();
    });

    test("returns null for empty string", () => {
      expect(getProviderByBaseUrl("")).toBeNull();
    });
  });

  describe("detectProvider", () => {
    test("detects provider from instance settings.json", () => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-test",
            ANTHROPIC_BASE_URL: "https://api.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.6-pro",
          },
        }),
      );

      expect(detectProvider(testDir)).toBe("mimo");
    });

    test("returns null when settings.json does not exist", () => {
      expect(detectProvider(join(testDir, "nonexistent"))).toBeNull();
    });

    test("returns null when settings.json has no env", () => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(join(testDir, "settings.json"), JSON.stringify({}));

      expect(detectProvider(testDir)).toBeNull();
    });

    test("returns null when env has no ANTHROPIC_BASE_URL", () => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: { ANTHROPIC_AUTH_TOKEN: "sk-test" },
        }),
      );

      expect(detectProvider(testDir)).toBeNull();
    });

    test("returns null for unrecognized base URL", () => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_BASE_URL: "https://custom.api.com/anthropic",
          },
        }),
      );

      expect(detectProvider(testDir)).toBeNull();
    });

    test("returns null for corrupted settings.json", () => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(join(testDir, "settings.json"), "not json");

      expect(detectProvider(testDir)).toBeNull();
    });

    test("disambiguates minimax vs minimax-highspeed by ANTHROPIC_MODEL", () => {
      mkdirSync(testDir, { recursive: true });

      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_BASE_URL: "https://api.minimax.io/anthropic",
            ANTHROPIC_MODEL: "MiniMax-M4[1m]",
          },
        }),
      );
      expect(detectProvider(testDir)).toBe("minimax");

      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_BASE_URL: "https://api.minimax.io/anthropic",
            ANTHROPIC_MODEL: "MiniMax-M4-Highspeed[1m]",
          },
        }),
      );
      expect(detectProvider(testDir)).toBe("minimax-highspeed");
    });

    test("disambiguates kimi vs kimi-highspeed by ANTHROPIC_MODEL", () => {
      mkdirSync(testDir, { recursive: true });

      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_BASE_URL: "https://api.moonshot.ai/anthropic",
            ANTHROPIC_MODEL: "kimi-k3.1-pro[1m]",
          },
        }),
      );
      expect(detectProvider(testDir)).toBe("kimi");

      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_BASE_URL: "https://api.moonshot.ai/anthropic",
            ANTHROPIC_MODEL: "kimi-k3.1-pro-highspeed[1m]",
          },
        }),
      );
      expect(detectProvider(testDir)).toBe("kimi-highspeed");
    });

    test("disambiguates mimo vs mimo-ultraspeed by ANTHROPIC_MODEL", () => {
      mkdirSync(testDir, { recursive: true });

      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_BASE_URL: "https://api.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.6-pro[1m]",
          },
        }),
      );
      expect(detectProvider(testDir)).toBe("mimo");

      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_BASE_URL: "https://api.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
          },
        }),
      );
      expect(detectProvider(testDir)).toBe("mimo-ultraspeed");
    });

    test("disambiguates mimo-token vs mimo-token-ultraspeed across regions", () => {
      mkdirSync(testDir, { recursive: true });

      for (const baseUrl of [
        "https://token-plan-cn.xiaomimimo.com/anthropic",
        "https://token-plan-sgp.xiaomimimo.com/anthropic",
        "https://token-plan-ams.xiaomimimo.com/anthropic",
      ]) {
        writeFileSync(
          join(testDir, "settings.json"),
          JSON.stringify({
            env: {
              ANTHROPIC_BASE_URL: baseUrl,
              ANTHROPIC_MODEL: "mimo-v2.6-pro[1m]",
            },
          }),
        );
        expect(detectProvider(testDir)).toBe("mimo-token");

        writeFileSync(
          join(testDir, "settings.json"),
          JSON.stringify({
            env: {
              ANTHROPIC_BASE_URL: baseUrl,
              ANTHROPIC_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
            },
          }),
        );
        expect(detectProvider(testDir)).toBe("mimo-token-ultraspeed");
      }
    });

    test("does not match highspeed models on unrecognized base URLs", () => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(
        join(testDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_BASE_URL: "https://custom.api.com/anthropic",
            ANTHROPIC_MODEL: "kimi-k3.1-pro-highspeed[1m]",
          },
        }),
      );
      expect(detectProvider(testDir)).toBeNull();
    });
  });

  describe("detectRegionFromBaseUrl", () => {
    test("detects cn region", () => {
      expect(detectRegionFromBaseUrl("https://token-plan-cn.xiaomimimo.com/anthropic")).toBe("cn");
    });

    test("detects sgp region", () => {
      expect(detectRegionFromBaseUrl("https://token-plan-sgp.xiaomimimo.com/anthropic")).toBe(
        "sgp",
      );
    });

    test("detects ams region", () => {
      expect(detectRegionFromBaseUrl("https://token-plan-ams.xiaomimimo.com/anthropic")).toBe(
        "ams",
      );
    });

    test("handles trailing slash", () => {
      expect(detectRegionFromBaseUrl("https://token-plan-sgp.xiaomimimo.com/anthropic/")).toBe(
        "sgp",
      );
    });

    test("returns null for unknown region code", () => {
      expect(
        detectRegionFromBaseUrl("https://token-plan-evil.xiaomimimo.com/anthropic"),
      ).toBeNull();
    });

    test("returns null for non-mimo-token URL", () => {
      expect(detectRegionFromBaseUrl("https://api.xiaomimimo.com/anthropic")).toBeNull();
    });

    test("returns null for empty string", () => {
      expect(detectRegionFromBaseUrl("")).toBeNull();
    });

    test("returns null for similar but wrong domain", () => {
      expect(detectRegionFromBaseUrl("https://token-plan-sgp.other.com/anthropic")).toBeNull();
    });
  });
});
