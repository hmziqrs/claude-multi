import { writeFileAtomicSync } from "./atomic-file";

const OWNER_ONLY = 0o600;

function assertParses(json: string): void {
  JSON.parse(json);
}

export function writeJsonFileAtomicSync(filePath: string, data: unknown): void {
  writeFileAtomicSync(filePath, JSON.stringify(data, null, 2), { newFileMode: OWNER_ONLY, verify: assertParses });
}

export function writeJsonFileAtomic(filePath: string, data: unknown): Promise<void> {
  return new Promise((resolve) => {
    writeJsonFileAtomicSync(filePath, data);
    resolve();
  });
}
