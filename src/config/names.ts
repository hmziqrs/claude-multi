const SAFE_INSTANCE_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

export function isSafeInstanceName(name: string): boolean {
  return SAFE_INSTANCE_NAME_RE.test(name) && !name.includes("..");
}
