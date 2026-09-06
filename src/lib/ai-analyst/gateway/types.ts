// ─── AI GATEWAY TYPES — Provider Abstraction Contracts ─────────────────────

export interface AIRequest {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  responseFormat?: "json" | "text";
}

export interface AIResponse {
  content: string;
  provider: string;
  model: string;
  tokensSent?: number;
  tokensReceived?: number;
  latencyMs: number;
  fromCache?: boolean;
}

export interface AIProvider {
  generate(request: AIRequest): Promise<AIResponse>;
  getProviderName(): string;
  getModelName(): string;
  isAvailable(): boolean;
}

export class AIProviderError extends Error {
  constructor(
    message: string,
    public provider: string,
    public statusCode?: number,
    public retryable: boolean = false
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}
