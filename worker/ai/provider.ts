/// <reference types="@cloudflare/workers-types" />

export type JsonSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required: string[];
  additionalProperties: false;
};

export type StructuredGenerationRequest = {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  maxTokens: number;
  temperature: number;
};

export interface AiProvider {
  readonly id: string;
  readonly model: string;
  generateStructured(request: StructuredGenerationRequest): Promise<unknown>;
}

/**
 * Provider boundary for structured clinical drafts.
 * Only the Workers AI adapter is enabled in this preview. Other vendors must
 * implement this interface and pass the same schema/evaluation suite before use.
 */
export function createAiProvider(binding: Ai, configuredModel?: string): AiProvider {
  const model = configuredModel?.trim() || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
  return {
    id: "cloudflare-workers-ai",
    model,
    async generateStructured(request) {
      const result = await binding.run(model, {
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.user }
        ],
        response_format: {
          type: "json_schema",
          json_schema: request.schema
        },
        max_tokens: request.maxTokens,
        temperature: request.temperature
      } as never);
      const output = (result as unknown as { response?: unknown }).response;
      if (!output || typeof output !== "object" || Array.isArray(output)) {
        throw new Error("AI provider returned no structured object");
      }
      return output;
    }
  };
}
