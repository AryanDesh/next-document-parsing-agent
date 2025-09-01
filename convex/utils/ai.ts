"use node";

import { Generation, GenerationConfig } from "@maximai/maxim-js";
import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { llmUsageValidator } from "../schema";
import { parseUnknownError } from "./error";
import {
  createAnalysisMetadata,
  executeWithTracing,
  generateGenerationId,
  logAnalysisError,
  MaximInstance,
} from "./maxim";

/**
 * AI Utilities - Common functions and intelligent model selection
 * Implements Anthropic's best practices and OpenAI model optimization
 */

// Enhanced OpenAI client with retry logic
export function createOpenAIClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.CONVEX_OPENAI_API_KEY,
  });
}

// Enhanced prompt builder using Anthropic's XML tag best practices
export function buildXMLPrompt(sections: {
  role?: string;
  instructions: string;
  context?: string;
  examples?: Array<{ input: string; output: string }>;
  thinking?: boolean;
  documents?: Array<{ title: string; content: string }>;
  question?: string;
}): string {
  const {
    role,
    instructions,
    context,
    examples,
    thinking,
    documents,
    question,
  } = sections;

  let prompt = "";

  // Role assignment (Anthropic best practice #4)
  if (role) {
    prompt += `You are ${role}.\n\n`;
  }

  // Main instructions (clear and specific - best practice #2)
  prompt += `<instructions>\n${instructions}\n</instructions>\n\n`;

  // Context information
  if (context) {
    prompt += `<context>\n${context}\n</context>\n\n`;
  }

  // Document sections (long documents before instructions - best practice #8)
  if (documents && documents.length > 0) {
    prompt += `<documents>\n`;
    documents.forEach((doc, index) => {
      prompt += `<document_${index + 1} title="${doc.title}">\n${doc.content}\n</document_${index + 1}>\n`;
    });
    prompt += `</documents>\n\n`;
  }

  // Examples (few-shot prompting - best practice #6)
  if (examples && examples.length > 0) {
    prompt += `<examples>\n`;
    examples.forEach((example, index) => {
      prompt += `<example_${index + 1}>\n<input>${example.input}</input>\n<output>${example.output}</output>\n</example_${index + 1}>\n`;
    });
    prompt += `</examples>\n\n`;
  }

  // Question or task
  if (question) {
    prompt += `<task>\n${question}\n</task>\n\n`;
  }

  // Chain of thought instructions (best practice #5)
  if (thinking) {
    prompt += `When generating your response, first think through the problem step by step within <thinking></thinking> tags. This space is for your reasoning process and will help ensure accuracy. After your thinking, provide your final answer.\n\n`;
  }

  return prompt.trim();
}

export async function callAIWithOptimalModel<T>(
  options: Parameters<typeof INTERNAL_callAIWithOptimalModel<T>>[0],
) {
  if (!options.maximInstance) {
    return executeWithTracing(async (maximInstance) => {
      return await INTERNAL_callAIWithOptimalModel({
        ...options,
        maximInstance,
      });
    });
  } else {
    return await INTERNAL_callAIWithOptimalModel(options);
  }
}

// Structured AI call with automatic model selection and XML prompting
export async function INTERNAL_callAIWithOptimalModel<T>(options: {
  prompt: string;
  schema?: z.ZodSchema<T>;
  systemMessage?: string;
  maxTokens?: number;
  temperature?: number;
  // Maxim tracing options
  claimId?: string;
  spanId?: string;
  generationName?: string;
  componentName?: string;
  maximInstance?: MaximInstance | null;
}): Promise<{
  content: T extends never ? string : T extends undefined ? string : T;
  usage?: typeof llmUsageValidator.type;
}> {
  const {
    prompt,
    schema,
    systemMessage = "You are a helpful AI assistant. Follow the instructions carefully and provide accurate responses.",
    maxTokens = 4000,
    claimId,
    spanId,
    generationName,
    componentName,
    maximInstance,
  } = options;

  if (!maximInstance) {
    throw new Error("Maxim instance not provided");
  }

  const openai = createOpenAIClient();

  // Initialize Maxim tracing if context provided
  let generation: Generation | null = null;
  let generationId: string | null = null;

  try {
    if (claimId && (spanId || componentName)) {
      if (maximInstance) {
        generationId = generateGenerationId(
          claimId,
          componentName || generationName || "ai_call",
        );

        const generationConfig: GenerationConfig = {
          id: generationId,
          name: generationName || `AI Generation: ${componentName}`,
          provider: "openai",
          model: "gpt-5-2025-08-07",
          messages: [
            { role: "system", content: systemMessage },
            { role: "user", content: prompt },
          ],
          modelParameters: {
            max_completion_tokens: maxTokens,
            response_format: schema ? "structured" : "text",
          },
          tags: {
            component: componentName || "unknown",
            hasSchema: schema ? "true" : "false",
          },
        };

        const generationMetadata = createAnalysisMetadata(
          componentName || "ai_call",
          {
            promptLength: prompt.length,
            systemMessageLength: systemMessage.length,
            maxTokens,
            claimId,
          },
        );
        if (schema) {
          generationMetadata["schema"] = schema._type;
        }

        if (spanId) {
          generation = maximInstance.logger.spanGeneration(
            spanId,
            generationConfig,
          );
        } else {
          // Create generation at trace level if no span provided
          const traceId = claimId; // Using claimId as traceId
          generation = maximInstance.logger.traceGeneration(
            traceId,
            generationConfig,
          );
        }

        generation.addMetadata(generationMetadata);
      }
    }

    const requestOptions: OpenAI.Chat.ChatCompletionCreateParams = {
      model: "gpt-5",
      messages: [
        { role: "system", content: systemMessage },
        { role: "user", content: prompt },
      ],
      max_completion_tokens: maxTokens,
    };

    // Add structured output if schema provided
    if (schema) {
      requestOptions.response_format = zodResponseFormat(
        schema,
        "structured_response",
      );
    }

    const startTime = Date.now();
    const response = await openai.chat.completions.create(requestOptions);
    const latencyMs = Date.now() - startTime;

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error(`No response content from model`);
    }

    // Log generation result to Maxim
    if (generation && response) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      generation.result(response as any);
    }

    const usageData = response.usage
      ? {
          completionTokens: response.usage.completion_tokens,
          promptTokens: response.usage.prompt_tokens,
          totalTokens: response.usage.total_tokens,
          latencyMs,
        }
      : undefined;

    // Parse structured response if schema provided
    if (schema) {
      try {
        const parsedContent = JSON.parse(content) as T extends never
          ? string
          : T extends undefined
            ? string
            : T;

        if (generation) {
          generation.addMetadata({
            responseType: "structured",
            parsedSuccessfully: true,
          });
        }

        return {
          content: parsedContent,
          usage: usageData,
        };
      } catch (parseError) {
        console.error("Failed to parse structured response:", parseError);

        if (generation) {
          generation.addMetadata({
            responseType: "structured",
            parsedSuccessfully: false,
            parseError: parseUnknownError(parseError),
          });
        }

        throw new Error(`Invalid JSON response from model`);
      }
    }

    if (generation) {
      generation.addMetadata({
        responseType: "text",
        parsedSuccessfully: true,
      });
    }

    return {
      content: content as T extends never
        ? string
        : T extends undefined
          ? string
          : T,
      usage: usageData,
    };
  } catch (error) {
    console.error(`AI call failed with model:`, error);

    // Log error to Maxim
    if (maximInstance && claimId) {
      await logAnalysisError(
        maximInstance.logger,
        claimId, // Using claimId as traceId
        error,
        claimId,
        componentName || "ai_call",
        {
          model: "gpt-5-2025-08-07",
          promptLength: prompt.length,
          generationId,
        },
      );
    }

    if (generation) {
      generation.error({
        message: parseUnknownError(error),
        code: "AI_GENERATION_ERROR",
      });
    }

    throw error;
  }
}
