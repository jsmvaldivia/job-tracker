export interface Env {
  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN: string;
  ANTHROPIC_API_KEY?: string;
  SESSION_SECRET: string;
  ALLOWED_ORIGIN?: string;

  // Provider selection: "anthropic" (default) or "openai-compatible"
  AI_PROVIDER?: string;
  // For openai-compatible providers (e.g. DeepSeek)
  AI_BASE_URL?: string;
  AI_MODEL?: string;
  AI_API_KEY?: string;
}
