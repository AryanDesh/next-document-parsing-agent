"use node";

import type { MaximLogger } from "@maximai/maxim-js";
import { Maxim } from "@maximai/maxim-js";

/**
 * Maxim SDK Integration Utilities
 * Comprehensive tracing and logging for claim analysis workflow
 */

export interface MaximInstance {
  maxim: Maxim;
  logger: MaximLogger;
}

/**
 * Initialize Maxim SDK for a Convex function
 * Creates a new instance for each function call (serverless pattern)
 */
export async function initializeMaxim(): Promise<MaximInstance | null> {
  try {
    const apiKey = process.env.MAXIM_API_KEY;
    const logRepoId = process.env.MAXIM_LOG_REPO_ID;

    if (!apiKey || !logRepoId) {
      console.warn(
        "Maxim SDK not configured: Missing MAXIM_API_KEY or MAXIM_LOG_REPO_ID",
      );
      return null;
    }

    const maxim = new Maxim({
      apiKey,
      baseUrl: process.env.MAXIM_BASE_URL || "https://app.getmaxim.ai",
      debug: process.env.MAXIM_DEBUG === "true",
    });

    const logger = await maxim.logger({ id: logRepoId });

    if (!logger) {
      console.warn("Failed to create Maxim logger");
      return null;
    }

    console.log("✅ Maxim SDK initialized successfully");
    return { maxim, logger };
  } catch (error) {
    console.error("Failed to initialize Maxim SDK:", error);
    return null;
  }
}

/**
 * Generate consistent IDs using the pattern: {claimId}-{entityType}-{identifier}
 */
export function generateMaximId(
  claimId: string,
  entityType: string,
  identifier: string,
): string {
  return `${claimId}-${entityType}-${identifier}`;
}

/**
 * Generate trace ID using claim ID
 */
export function generateTraceId(claimId: string): string {
  return claimId;
}

/**
 * Generate span ID for analysis components
 */
export function generateSpanId(claimId: string, component: string): string {
  return generateMaximId(claimId, "span", component);
}

/**
 * Generate generation ID for AI calls
 */
export function generateGenerationId(
  claimId: string,
  component: string,
): string {
  return generateMaximId(claimId, "generation", component);
}

/**
 * Generate retrieval ID for document operations
 */
export function generateRetrievalId(
  claimId: string,
  operation: string,
): string {
  return generateMaximId(claimId, "retrieval", operation);
}

/**
 * Generate tool call ID for external service calls
 */
export function generateToolCallId(claimId: string, toolName: string): string {
  return generateMaximId(claimId, "toolCall", toolName);
}

/**
 * Generate event ID for progress tracking
 */
export function generateEventId(claimId: string, event: string): string {
  return generateMaximId(claimId, "event", event);
}

/**
 * Generate error ID for error tracking
 */
export function generateErrorId(claimId: string, errorType: string): string {
  return generateMaximId(claimId, "error", errorType);
}

/**
 * Safe cleanup wrapper that ensures Maxim cleanup is called
 */
export async function withMaximCleanup<T>(
  maximInstance: MaximInstance | null,
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } finally {
    if (maximInstance) {
      try {
        await maximInstance.maxim.cleanup();
        console.log("✅ Maxim SDK cleanup completed");
      } catch (error) {
        console.error("❌ Error during Maxim cleanup:", error);
      }
    }
  }
}

/**
 * Create standard metadata for analysis components
 */
export function createAnalysisMetadata(
  component: string,
  additionalMetadata?: Record<string, unknown>,
): Record<string, unknown> {
  const metadata: Record<string, unknown> = {
    component,
    environment: process.env.NODE_ENV || "development",
  };

  if (additionalMetadata) {
    Object.assign(metadata, additionalMetadata);
  }

  return metadata;
}

/**
 * Log analysis progress as events
 */
export async function logAnalysisProgress(
  logger: MaximLogger,
  traceId: string,
  stage: string,
  claimId: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  try {
    const eventId = generateEventId(claimId, stage);

    // Use logger method to log trace event
    logger.traceEvent(
      traceId,
      eventId,
      `Analysis Progress: ${stage}`,
      {
        stage,
        claimId,
        workflow: "claimAnalysis",
      },
      metadata,
    );
  } catch (error) {
    console.error("Failed to log analysis progress:", error);
  }
}

/**
 * Log errors with rich context
 */
export async function logAnalysisError(
  logger: MaximLogger,
  traceId: string,
  error: unknown,
  claimId: string,
  component: string,
  additionalContext?: Record<string, unknown>,
): Promise<void> {
  try {
    const errorId = generateErrorId(claimId, component);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;

    logger.traceError(traceId, {
      id: errorId,
      message: errorMessage,
      type: error instanceof Error ? error.constructor.name : "UnknownError",
      code: "ANALYSIS_ERROR",
      metadata: {
        component,
        claimId,
        stack: errorStack,
        ...additionalContext,
      },
      tags: {
        severity: "error",
        component,
        claimId,
      },
    });
  } catch (logError) {
    console.error("Failed to log analysis error:", logError);
  }
}

/**
 * Helper to safely execute operations with Maxim tracing
 */
export async function executeWithTracing<T>(
  operation: (maximInstance: MaximInstance | null) => Promise<T>,
): Promise<T> {
  const maximInstance = await initializeMaxim();

  return withMaximCleanup(maximInstance, async () => {
    return operation(maximInstance);
  });
}
