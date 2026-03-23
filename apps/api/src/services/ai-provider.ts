import Anthropic from "@anthropic-ai/sdk";

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface ToolProperty {
  type: "string" | "number" | "array";
  items?: { type: string };
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, ToolProperty>;
    required: string[];
  };
}

export interface LLMProvider {
  complete(messages: Message[], maxTokens: number): Promise<string>;
  completeWithTool<T>(messages: Message[], tool: ToolDefinition, maxTokens: number): Promise<T | null>;
}

export interface LLMConfig {
  provider: "anthropic" | "openai-compatible";
  apiKey: string;
  baseUrl?: string;
  model?: string;
}

export function createProvider(config: LLMConfig): LLMProvider {
  if (config.provider === "anthropic") {
    return new AnthropicProvider(config.apiKey, config.model ?? "claude-sonnet-4-20250514");
  }
  return new OpenAICompatibleProvider(
    config.apiKey,
    config.baseUrl ?? "https://api.deepseek.com",
    config.model ?? "deepseek-chat",
  );
}

class AnthropicProvider implements LLMProvider {
  private client: Anthropic;
  constructor(
    apiKey: string,
    private model: string,
  ) {
    this.client = new Anthropic({ apiKey });
  }

  async complete(messages: Message[], maxTokens: number): Promise<string> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: maxTokens,
      messages,
    });
    const block = response.content.find((b) => b.type === "text");
    return block?.type === "text" ? block.text : "";
  }

  async completeWithTool<T>(messages: Message[], tool: ToolDefinition, maxTokens: number): Promise<T | null> {
    const anthropicTool = {
      name: tool.name,
      description: tool.description,
      input_schema: {
        type: "object" as const,
        properties: tool.parameters.properties,
        required: tool.parameters.required,
      },
    };

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: maxTokens,
      tools: [anthropicTool],
      tool_choice: { type: "tool", name: tool.name },
      messages,
    });

    const block = response.content.find((b) => b.type === "tool_use");
    if (block?.type === "tool_use") {
      // Validate input is an object before casting
      if (typeof block.input === "object" && block.input !== null) {
        return block.input as T;
      }
    }
    return null;
  }
}

interface OpenAIMessage {
  role: "user" | "assistant";
  content: string;
}

interface OpenAIToolCall {
  function: { arguments: string };
}

interface OpenAIChoice {
  message: {
    content: string | null;
    tool_calls?: OpenAIToolCall[];
  };
}

interface OpenAIResponse {
  choices: OpenAIChoice[];
}

class OpenAICompatibleProvider implements LLMProvider {
  constructor(
    private apiKey: string,
    private baseUrl: string,
    private model: string,
  ) {}

  private async request(body: object): Promise<OpenAIResponse> {
    const res = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`LLM API error: ${res.status} ${await res.text()}`);
    }

    return (await res.json()) as OpenAIResponse;
  }

  async complete(messages: Message[], maxTokens: number): Promise<string> {
    const data = await this.request({
      model: this.model,
      max_tokens: maxTokens,
      messages: messages as OpenAIMessage[],
    });
    return data.choices[0]?.message?.content ?? "";
  }

  async completeWithTool<T>(messages: Message[], tool: ToolDefinition, maxTokens: number): Promise<T | null> {
    const data = await this.request({
      model: this.model,
      max_tokens: maxTokens,
      messages: messages as OpenAIMessage[],
      tools: [
        {
          type: "function",
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters,
          },
        },
      ],
      tool_choice: { type: "function", function: { name: tool.name } },
    });

    const toolCall = data.choices[0]?.message?.tool_calls?.[0];
    if (toolCall) {
      try {
        const parsed = JSON.parse(toolCall.function.arguments);
        if (typeof parsed === "object" && parsed !== null) {
          return parsed as T;
        }
      } catch {
        return null;
      }
    }
    return null;
  }
}
