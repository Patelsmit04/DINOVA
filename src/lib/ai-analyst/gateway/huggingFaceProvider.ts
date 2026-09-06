// ─── HUGGING FACE PROVIDER — Hugging Face Inference API Integration ────────
import type { AIProvider, AIRequest, AIResponse } from "./types";
import { AIProviderError } from "./types";
import { AI_CONFIG } from "../constants";

export class HuggingFaceProvider implements AIProvider {
  private apiKey: string;
  private model: string;

  constructor() {
    this.apiKey = process.env.HUGGINGFACE_API_KEY || "";
    this.model = process.env.HUGGINGFACE_MODEL || AI_CONFIG.fallbackModel;
  }

  getProviderName(): string {
    return "huggingface";
  }

  getModelName(): string {
    return this.model;
  }

  isAvailable(): boolean {
    return this.apiKey.length > 0;
  }

  async generate(request: AIRequest): Promise<AIResponse> {
    if (!this.isAvailable()) {
      throw new AIProviderError("Hugging Face API key not configured", "huggingface", undefined, false);
    }

    const startTime = Date.now();

    // Use the Inference API (text-generation with chat template)
    const body = {
      model: this.model,
      messages: [
        { role: "system", content: request.systemPrompt },
        { role: "user", content: request.userPrompt },
      ],
      max_tokens: request.maxTokens || AI_CONFIG.maxTokens,
      temperature: request.temperature ?? AI_CONFIG.temperature,
      stream: false,
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AI_CONFIG.timeoutMs);

    try {
      const response = await fetch("https://api-inference.huggingface.co/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500 || response.status === 503;
        throw new AIProviderError(
          `Hugging Face API error: ${response.status}`,
          "huggingface",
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
        provider: "huggingface",
        model: data.model || this.model,
        tokensSent: usage.prompt_tokens,
        tokensReceived: usage.completion_tokens,
        latencyMs,
      };
    } catch (error) {
      clearTimeout(timeout);

      if (error instanceof AIProviderError) throw error;

      if ((error as Error).name === "AbortError") {
        throw new AIProviderError("Hugging Face request timed out", "huggingface", undefined, true);
      }

      throw new AIProviderError(
        `Hugging Face request failed: ${(error as Error).message}`,
        "huggingface",
        undefined,
        true
      );
    }
  }
}
