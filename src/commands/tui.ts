import type { Command } from "commander";
import { failWith } from "@/commands/shared";
import { checkForUpdatesOnce } from "@/commands/update-check";
import { toMessage } from "@/errors";

async function launchInteractiveMode(): Promise<void> {
  try {
    const [{ render }, React, { App }] = await Promise.all([import("ink"), import("react"), import("@/ink/App")]);
    const { waitUntilExit } = render(React.createElement(App));
    await waitUntilExit();
  } catch (error: unknown) {
    failWith(`✗ Error launching interactive mode: ${toMessage(error)}`);
  }
}

export function registerTui(program: Command): void {
  program.action(async () => {
    await launchInteractiveMode();
    await checkForUpdatesOnce();
  });
}
