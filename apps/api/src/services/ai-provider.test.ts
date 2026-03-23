import { describe, it, expect, vi, beforeEach } from "vitest";
import { createProvider } from "./ai-provider";
import type { LLMConfig, ToolDefinition, Message } from "./ai-provider";

const TEST_TOOL: ToolDefinition = {
  name: "extract_info",
  description: "Extract info",
  parameters: {
    type: "object",
    properties: {
      company: { type: "string" },
      role: { type: "string" },
    },
    required: ["company", "role"],
  },
};

const TEST_MESSAGES: Message[] = [{ role: "user", content: "Hello" }];

// Mock the Anthropic SDK
const mockAnthropicCreate = vi.fn();
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = { create: mockAnthropicCreate };
    },
  };
});

describe("createProvider", () => {
  it("returns AnthropicProvider for anthropic config", () => {
    const provider = createProvider({ provider: "anthropic", apiKey: "test-key" });
    expect(provider).toBeDefined();
    expect(provider.complete).toBeInstanceOf(Function);
    expect(provider.completeWithTool).toBeInstanceOf(Function);
  });

  it("returns OpenAICompatibleProvider for openai-compatible config", () => {
    const provider = createProvider({
      provider: "openai-compatible",
      apiKey: "test-key",
      baseUrl: "https://api.example.com",
      model: "test-model",
    });
    expect(provider).toBeDefined();
    expect(provider.complete).toBeInstanceOf(Function);
    expect(provider.completeWithTool).toBeInstanceOf(Function);
  });
});

describe("AnthropicProvider", () => {
  beforeEach(() => {
    mockAnthropicCreate.mockReset();
  });

  it("complete returns text from response", async () => {
    mockAnthropicCreate.mockResolvedValue({
      content: [{ type: "text", text: "Hello world" }],
    });

    const provider = createProvider({ provider: "anthropic", apiKey: "test-key" });
    const result = await provider.complete(TEST_MESSAGES, 1024);
    expect(result).toBe("Hello world");
  });

  it("completeWithTool returns parsed tool input", async () => {
    mockAnthropicCreate.mockResolvedValue({
      content: [{ type: "tool_use", name: "extract_info", input: { company: "Acme", role: "Engineer" } }],
    });

    const provider = createProvider({ provider: "anthropic", apiKey: "test-key" });
    const result = await provider.completeWithTool<{ company: string; role: string }>(
      TEST_MESSAGES,
      TEST_TOOL,
      1024,
    );
    expect(result).toEqual({ company: "Acme", role: "Engineer" });
  });

  it("completeWithTool returns null when no tool_use block", async () => {
    mockAnthropicCreate.mockResolvedValue({
      content: [{ type: "text", text: "No tool call" }],
    });

    const provider = createProvider({ provider: "anthropic", apiKey: "test-key" });
    const result = await provider.completeWithTool(TEST_MESSAGES, TEST_TOOL, 1024);
    expect(result).toBeNull();
  });
});

describe("OpenAICompatibleProvider", () => {
  const config: LLMConfig = {
    provider: "openai-compatible",
    apiKey: "test-key",
    baseUrl: "https://api.example.com",
    model: "test-model",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("complete returns text from response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{ message: { content: "Hello from OpenAI" } }],
      }),
    }));

    const provider = createProvider(config);
    const result = await provider.complete(TEST_MESSAGES, 1024);
    expect(result).toBe("Hello from OpenAI");
  });

  it("complete throws on non-ok response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve("Unauthorized"),
    }));

    const provider = createProvider(config);
    await expect(provider.complete(TEST_MESSAGES, 1024)).rejects.toThrow("LLM API error: 401 Unauthorized");
  });

  it("completeWithTool returns parsed tool call arguments", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{
          message: {
            tool_calls: [{
              function: { arguments: '{"company":"Acme","role":"Engineer"}' },
            }],
          },
        }],
      }),
    }));

    const provider = createProvider(config);
    const result = await provider.completeWithTool<{ company: string; role: string }>(
      TEST_MESSAGES,
      TEST_TOOL,
      1024,
    );
    expect(result).toEqual({ company: "Acme", role: "Engineer" });
  });

  it("completeWithTool returns null on malformed JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{
          message: {
            tool_calls: [{
              function: { arguments: "not valid json{{{" },
            }],
          },
        }],
      }),
    }));

    const provider = createProvider(config);
    const result = await provider.completeWithTool(TEST_MESSAGES, TEST_TOOL, 1024);
    expect(result).toBeNull();
  });

  it("completeWithTool returns null when no tool_calls", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{ message: { content: "No tool call" } }],
      }),
    }));

    const provider = createProvider(config);
    const result = await provider.completeWithTool(TEST_MESSAGES, TEST_TOOL, 1024);
    expect(result).toBeNull();
  });

  it("sends correct headers and auth", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{ message: { content: "ok" } }],
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const provider = createProvider(config);
    await provider.complete(TEST_MESSAGES, 1024);

    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.example.com/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-key",
        },
      }),
    );
  });
});
