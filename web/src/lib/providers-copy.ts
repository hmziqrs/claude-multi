import type { RichBlock } from "@hmziqrs/brand-core/rich-blocks";
import { templateCount } from "#src/lib/templates";

export const howToChoose = (providerCount: number): RichBlock[] => [
  [
    "p",
    `Start with how you pay. GLM is subscription-only: the Anthropic endpoint requires a Coding Plan, and there is no metered equivalent. DeepSeek, OpenRouter, and LongCat sell API tokens only. StepFun, BytePlus, and OpenCode Go are monthly plans. MiniMax sells both from the same URL, so the key type decides which quota is billed. MiMo, Kimi, and Qwen have separate subscription templates because those plans use different endpoints, and Kimi, MiMo, and MiniMax also offer dedicated highspeed and ultraspeed templates for latency-sensitive work, which is why ${providerCount} providers produce ${templateCount} templates.`,
  ],
  [
    "p",
    "Context is no longer the main filter. Kimi Code and BytePlus use a 256K window. The rest map a 1M-context model, such as GLM-5.4 and GLM-5.3-Flash, MiniMax-M4, DeepSeek Flash, MiMo V2.6, Kimi K3.1 Pro, and Qwen4-Max alongside the Qwen 3.8 and 3.7 models, Step 5, and LongCat-2.5. Claude Code caps output at 128,000 tokens for these unrecognized model IDs, so larger model maximums do not change the practical ceiling.",
  ],
  [
    "p",
    "Price, speed tiers, and plan coverage are the real differences. DeepSeek puts a cheap Flash model in every slot, while MiniMax uses M4 in the main slots and M3.1 Flash in haiku and subagents. MiMo's Flash is cheaper still, while MiMo Ultraspeed (`mimo-ultraspeed` and `mimo-token-ultraspeed`) runs up to 20x faster at 10x the price or credit cost ($4.35/$8.70 per 1M vs $0.435/$0.87; Pro or Max only on Token Plan). Kimi charges flagship rates and offers `kimi-highspeed` (2-3x faster) at 2x the input/output price ($4/$20 vs $2/$10), so standard speed stays the default. MiniMax does the same with `minimax-highspeed` ($1.60/$6.20 vs $0.80/$3.10), pay-as-you-go keys only. Qwen's pay-as-you-go route reaches Qwen4-Max and Qwen3.8-Flash, as does the Token Plan from $6 a month, while the Coding Plan covers only qwen3.7-plus among current Qwen models. GLM runs GLM-5.4 (1.5x quota vs GLM-5.3) on a fixed credit plan. Pick the route that matches the models and speed tier you need, not just the lowest headline rate.",
  ],
  [
    "p",
    "Then check geography. The MiMo Token Plan has CN, SG, and EU endpoints, and Qwen has separate international and China hosts. Pick the endpoint that matches your account and latency, not the one in the example.",
  ],
];

export const templateIntro =
  "Each template pre-fills `ANTHROPIC_BASE_URL`, model mappings, and related env vars into your instance's `settings.json`. You only need to supply your API key.";

export const templateNote =
  "The table reflects the current templates. OpenRouter maps the Fable alias to Claude Fable, every other template maps it to its primary model, and the effort-capable templates set `CLAUDE_CODE_ALWAYS_ENABLE_EFFORT=1`. Each provider page lists the live env vars and any manual options, such as DeepSeek V4-Pro.";

export const planIntro =
  "Some providers offer two access models, a pay-per-token API and a subscription/coding plan, each with a different base URL. Use the right template for your account type:";

export const planColumns = ["Provider", "Pay-per-token template", "Subscription template"];

export const planRows = [
  ["Xiaomi MiMo", "mimo, mimo-ultraspeed", "mimo-token, mimo-token-ultraspeed (regional URL; Pro/Max for Ultraspeed)"],
  ["Alibaba Qwen", "qwen", "qwen-token, qwen-coding"],
  ["GLM (Z.ai)", "no pay-per-token template", "glm (coding-plan-only)"],
  ["MiniMax", "minimax", "same URL, different key type"],
  ["Moonshot Kimi", "kimi, kimi-highspeed", "kimi-code"],
  ["DeepSeek", "deepseek", "pay per token only"],
  ["StepFun", "no pay-per-token template", "stepfun"],
  ["BytePlus", "no pay-per-token template", "byteplus"],
  ["OpenCode", "no pay-per-token template", "opencode-go"],
  ["OpenRouter", "openrouter", "pay per token only"],
  ["Ollama Cloud", "ollama-cloud", "same URL and key"],
  ["Meituan LongCat", "longcat", "pay per token only"],
];

export const providerNotes: RichBlock[] = [
  [
    "ul",
    [
      "GLM: the Anthropic-compatible endpoint (`api.z.ai/api/anthropic`) is exclusive to the Z.ai Coding Plan subscription. The metered API only exposes an OpenAI-compatible URL. GLM-5.4 (native vision, 1.5x quota vs GLM-5.3) fills primary, opus, sonnet, and fable; GLM-5.3-Flash fills haiku (no GLM-5.4-Flash exists). Sets 1M max context, 1M auto-compact window, and effort `max`.",
      "DeepSeek: the template uses `deepseek-flash[1m]` in primary, opus, sonnet, and fable, and `deepseek-flash` in haiku and subagents. V4-Pro is the previous generation and remains a manual option. There is no released V4.1 Pro.",
      "MiMo: `mimo` and `mimo-token` use V2.6-Pro and V2.6-Flash. `mimo-ultraspeed` and `mimo-token-ultraspeed` use `mimo-v2.6-pro-ultraspeed[1m]` (up to 20x output speed) for main slots and Flash for haiku/subagents. They cost 10x the price or credits ($4.35/$8.70 vs $0.435/$0.87 per 1M) and run on the real-time API only (no Batch API). Token Plan Ultraspeed requires Pro or Max (not Lite or Standard). Token Plan defaults to the CN regional endpoint; update `ANTHROPIC_BASE_URL` for SG or EU.",
      "MiniMax: both plans use the same `api.minimax.io` endpoint; the API key type determines which quota is consumed. `MiniMax-M4[1m]` fills primary, opus, sonnet, and fable, and `MiniMax-M3.1-Flash[1m]` fills haiku and subagents. M4 has a 1M token context window, a 262,144 output maximum, and always-on thinking. M3.1 Flash remains the cheaper fast model, with a 512K output maximum. M3 remains available as the previous generation. M4 costs $0.80/$3.10 per 1M tokens; M3.1 Flash costs $0.15/$0.60. The `minimax-highspeed` template fills the main slots with `MiniMax-M4-Highspeed[1m]` at 2x the M4 rate ($1.60/$6.20), pay-as-you-go keys only.",
      "Kimi: K2.5 was retired on 2026-08-31 and returns an error. K2.6 and K2.7 closed to new users on 2026-10-31 and retire by the end of December. `kimi` uses K3.1 Pro in every slot ($2/$10 per 1M, $0.20 cache read). `kimi-highspeed` uses `kimi-k3.1-pro-highspeed[1m]` (2-3x faster, 2x input/output cost at $4/$20 per 1M; cache read stays $0.20) for primary/opus/sonnet/fable and standard `kimi-k3.1-pro[1m]` for haiku/subagents.",
      "Qwen: pay-as-you-go uses `qwen4-max` (GA 2026-11-16; 1M context, 131K non-thinking / 262K combined max output), `qwen3.7-plus`, and `qwen3.8-flash` with a 983616 thinking-mode context setting and a 128000 output ceiling. The Coding Plan uses `qwen3.7-plus` in every slot and does not support `qwen4-max` or `qwen3.8-*`. Qwen3-Coder-Next and Qwen3-Coder-Plus are not on the Anthropic-compatible matrix.",
    ],
  ],
];
