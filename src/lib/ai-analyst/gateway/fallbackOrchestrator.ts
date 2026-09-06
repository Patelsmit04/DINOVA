// ─── FALLBACK ORCHESTRATOR — Primary → Fallback → Mock Pipeline ────────────
import type { AIProvider, AIRequest, AIResponse } from "./types";
import { AIProviderError } from "./types";
import { OpenRouterProvider } from "./openRouterProvider";
import { HuggingFaceProvider } from "./huggingFaceProvider";
import { MockAIProvider } from "./mockProvider";
import { AI_CONFIG } from "../constants";

export class FallbackOrchestrator {
  private providers: AIProvider[];
  private mockProvider: MockAIProvider;

  constructor() {
    const primary = AI_CONFIG.primaryProvider;
    const fallback = AI_CONFIG.fallbackProvider;

    const providerMap: Record<string, () => AIProvider> = {
      openrouter: () => new OpenRouterProvider(),
      huggingface: () => new HuggingFaceProvider(),
    };

    this.providers = [];

    // Add primary provider
    if (providerMap[primary]) {
      const p = providerMap[primary]();
      if (p.isAvailable()) this.providers.push(p);
    }

    // Add fallback provider (if different from primary)
    if (fallback !== primary && providerMap[fallback]) {
      const p = providerMap[fallback]();
      if (p.isAvailable()) this.providers.push(p);
    }

    this.mockProvider = new MockAIProvider();
  }

  async generate(request: AIRequest): Promise<AIResponse & { fallbackUsed: boolean; errors: string[] }> {
    const errors: string[] = [];

    // Try each provider in order
    for (const provider of this.providers) {
      try {
        const response = await provider.generate(request);
        return { ...response, fallbackUsed: this.providers.indexOf(provider) > 0, errors };
      } catch (error) {
        const msg = error instanceof AIProviderError
          ? `${error.provider}: ${error.message}`
          : `${provider.getProviderName()}: ${(error as Error).message}`;

        errors.push(msg);
        console.error(`[AI Analyst] Provider ${provider.getProviderName()} failed:`, msg);

        // If not retryable, skip to next provider
        if (error instanceof AIProviderError && !error.retryable) continue;

        // If retryable, try one retry
        if (error instanceof AIProviderError && error.retryable) {
          try {
            await new Promise(resolve => setTimeout(resolve, 1000));
            const retryResponse = await provider.generate(request);
            return { ...retryResponse, fallbackUsed: this.providers.indexOf(provider) > 0, errors };
          } catch (retryError) {
            errors.push(`${provider.getProviderName()} retry failed`);
            continue;
          }
        }
      }
    }

    // All providers failed — use mock
    console.warn("[AI Analyst] All AI providers failed. Using MockAIProvider.");
    const mockResponse = await this.mockProvider.generate(request);
    return {
      ...mockResponse,
      provider: "deterministic_fallback",
      fallbackUsed: true,
      errors,
    };
  }

  getAvailableProviders(): string[] {
    return [
      ...this.providers.map(p => p.getProviderName()),
      "mock (always available)",
    ];
  }
}

// Singleton instance
let orchestratorInstance: FallbackOrchestrator | null = null;

export function getAIOrchestrator(): FallbackOrchestrator {
  if (!orchestratorInstance) {
    orchestratorInstance = new FallbackOrchestrator();
  }
  return orchestratorInstance;
}
