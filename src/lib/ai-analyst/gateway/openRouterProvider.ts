// ─── OPENROUTER PROVIDER — OpenRouter API Integration ──────────────────────
import type { AIProvider, AIRequest, AIResponse } from "./types";
import { AIProviderError } from "./types";
import { AI_CONFIG } from "../constants";

export class OpenRouterProvider implements AIProvider {
  private apiKey: string;
  private model: string;

  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY || "";
    this.model = process.env.OPENROUTER_MODEL || AI_CONFIG.primaryModel;
  }

  getProviderName(): string {
    return "openrouter";
  }

  getModelName(): string {
    return this.model;
  }

  isAvailable(): boolean {
    return this.apiKey.length > 0;
  }

  async generate(request: AIRequest): Promise<AIResponse> {
    if (!this.isAvailable()) {
      throw new AIProviderError("OpenRouter API key not configured", "openrouter", undefined, false);
    }

    const startTime = Date.now();

    const body = {
      model: this.model,
      messages: [
        { role: "system", content: request.systemPrompt },
        { role: "user", content: request.userPrompt },
      ],
      max_tokens: request.maxTokens || AI_CONFIG.maxTokens,
      temperature: request.temperature ?? AI_CONFIG.temperature,
      ...(request.responseFormat === "json" ? { response_format: { type: "json_object" } } : {}),
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AI_CONFIG.timeoutMs);

    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://dinova.app",
          "X-Title": "DINOVA AI Analyst",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const errorText = await response.text().catch(() => "Unknown error");
        const retryable = response.status === 429 || response.status >= 500;
        throw new AIProviderError(
          `OpenRouter API error: ${response.status}`,
          "openrouter",
          response.status,
          retryable
        );
      }

      const data = await response.json();
      const latencyMs = Date.now() - startTime;

      const content = data.choices?.[0]?.message?.content || "";
      const usage = data.usage || {};

      return {
        content,
        provider: "openrouter",
        model: data.model || this.model,
        tokensSent: usage.prompt_tokens,
        tokensReceived: usage.completion_tokens,
        latencyMs,
      };
    } catch (error) {
      clearTimeout(timeout);

      if (error instanceof AIProviderError) throw error;

      if ((error as Error).name === "AbortError") {
        throw new AIProviderError("OpenRouter request timed out", "openrouter", undefined, true);
      }

      throw new AIProviderError(
        `OpenRouter request failed: ${(error as Error).message}`,
        "openrouter",
        undefined,
        true
      );
    }
  }
}
