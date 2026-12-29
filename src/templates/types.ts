export type AuthEnvVar = "ANTHROPIC_AUTH_TOKEN" | "ANTHROPIC_API_KEY";

export interface ProviderTemplate {
  name: string;
  displayName: string;
  description: string;
  warning?: string;
  authEnvVar?: AuthEnvVar;
  settings: {
    env: Record<string, string>;
    includeCoAuthoredBy: boolean;
    alwaysThinkingEnabled: boolean;
  };
}

export interface ProviderRegion {
  label: string;
  baseUrl: string;
}
