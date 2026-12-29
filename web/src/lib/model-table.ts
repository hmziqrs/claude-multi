import { getAvailableProviders } from "@/templates";

const MAIN = "primary/opus/sonnet/fable";
const FAST = "haiku/subagents";

const COST_NOTES: Record<string, string> = {
  "minimax-highspeed": "2x input/output cost, pay-as-you-go keys only",
  "mimo-ultraspeed": "10x cost, real-time only",
  "mimo-token-ultraspeed": "10x credits, Pro or Max only",
  "kimi-highspeed": "2x input/output cost",
};

const OPTIONAL_MODELS: Record<string, string> = {
  deepseek: "deepseek-v4-pro[1m]",
};

function slotModels(env: Record<string, string>): string[] {
  const main = [env["ANTHROPIC_MODEL"], env["ANTHROPIC_DEFAULT_OPUS_MODEL"], env["ANTHROPIC_DEFAULT_SONNET_MODEL"]];
  const rest = [
    env["ANTHROPIC_DEFAULT_FABLE_MODEL"],
    env["ANTHROPIC_DEFAULT_HAIKU_MODEL"],
    env["CLAUDE_CODE_SUBAGENT_MODEL"],
  ];
  return [...new Set([...main, ...rest].filter((model): model is string => Boolean(model)))];
}

function modelCell(name: string, env: Record<string, string>): string {
  const models = slotModels(env);
  const split = models.length === 2 && env["ANTHROPIC_DEFAULT_SONNET_MODEL"] === models[0];
  const note = COST_NOTES[name];
  const optional = OPTIONAL_MODELS[name];
  const cells = split
    ? [`${models[0]} (${[MAIN, note].filter(Boolean).join(", ")})`, `${models[1]} (${FAST})`]
    : models;
  return [...cells, ...(optional ? [`${optional} (optional)`] : [])].join(", ");
}

export function modelTable(): string {
  const rows = getAvailableProviders().map(({ name, displayName, settings: { env } }) => {
    const host = new URL(env["ANTHROPIC_BASE_URL"] ?? "").hostname;
    return `| ${displayName} (\`${name}\`) | ${host} | ${modelCell(name, env)} |`;
  });
  return ["| Provider | Endpoint | Models |", "|----------|----------|--------|", ...rows].join("\n");
}
