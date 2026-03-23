import { Hono } from "hono";
import type { AppContext } from "../types/context";
import type { ParseJdRequest, DraftCoverLetterRequest, SuggestFollowupRequest } from "@job-tracker/types/api";
import { parseJobDescription, draftCoverLetter, suggestFollowup } from "../services/ai";
import { createProvider } from "../services/ai-provider";
import type { LLMConfig } from "../services/ai-provider";

function getLLMConfig(env: AppContext["Bindings"]): LLMConfig {
  const provider = (env.AI_PROVIDER ?? "anthropic") as string;
  if (provider !== "anthropic" && provider !== "openai-compatible") {
    throw new Error(`Unknown AI_PROVIDER: "${provider}". Must be "anthropic" or "openai-compatible".`);
  }

  if (provider === "openai-compatible") {
    if (!env.AI_API_KEY) {
      throw new Error("AI_API_KEY is required when AI_PROVIDER is \"openai-compatible\".");
    }
    return {
      provider,
      apiKey: env.AI_API_KEY,
      baseUrl: env.AI_BASE_URL,
      model: env.AI_MODEL,
    };
  }

  if (!env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is required when AI_PROVIDER is \"anthropic\".");
  }
  return {
    provider: "anthropic",
    apiKey: env.ANTHROPIC_API_KEY,
    model: env.AI_MODEL,
  };
}

export const ai = new Hono<AppContext>();

ai.post("/parse-jd", async (c) => {
  const body = await c.req.json<ParseJdRequest>();
  const llm = createProvider(getLLMConfig(c.env));
  const data = await parseJobDescription(llm, body.text);
  return c.json({ data, error: null });
});

ai.post("/draft-cover-letter", async (c) => {
  const body = await c.req.json<DraftCoverLetterRequest>();
  const db = c.get("db");
  const llm = createProvider(getLLMConfig(c.env));
  const data = await draftCoverLetter(llm, db, body.application_id);
  return c.json({ data, error: null });
});

ai.post("/suggest-followup", async (c) => {
  const body = await c.req.json<SuggestFollowupRequest>();
  const db = c.get("db");
  const llm = createProvider(getLLMConfig(c.env));
  const data = await suggestFollowup(llm, db, body.application_id);
  return c.json({ data, error: null });
});
