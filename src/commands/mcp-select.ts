import prompts from "prompts";
import type { Instance } from "@/config";

export async function nameOrPrompt(name: string, message: string, instances: Instance[]): Promise<string | undefined> {
  if (name) return name;
  const response = await prompts({
    type: "select",
    name: "selected",
    message,
    choices: instances.map((instance) => ({ title: instance.name, value: instance.name })),
  });
  return response.selected as string | undefined;
}
