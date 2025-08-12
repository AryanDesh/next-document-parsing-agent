/**
 * Centralized retry utility for all operations in the codebase
 */

interface RetryConfig {
  maxAttempts?: number;
  baseDelayMs?: number;
  backoffMultiplier?: number;
  maxDelayMs?: number;
}

const DEFAULT_RETRY_CONFIG: Required<RetryConfig> = {
  maxAttempts: 3,
  baseDelayMs: 1000,
  backoffMultiplier: 2,
  maxDelayMs: 30000,
};

/**
 * Generic retry function with exponential backoff
 * @param operation - The async operation to retry
 * @param config - Retry configuration
 * @returns Promise with the result of the operation
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config: RetryConfig = {},
): Promise<T> {
  const { maxAttempts, baseDelayMs, backoffMultiplier, maxDelayMs } = {
    ...DEFAULT_RETRY_CONFIG,
    ...config,
  };

  let lastError: Error = new Error("No attempts made");

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;

      // Don't retry on the last attempt
      if (attempt === maxAttempts) {
        break;
      }

      // Calculate delay with exponential backoff
      const delayMs = Math.min(
        baseDelayMs * Math.pow(backoffMultiplier, attempt - 1),
        maxDelayMs,
      );

      console.log(
        `Operation failed (attempt ${attempt}/${maxAttempts}), retrying in ${delayMs}ms:`,
        error,
      );

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  // All attempts failed
  throw new Error(
    `Operation failed after ${maxAttempts} attempts. Last error: ${lastError.message}`,
  );
}

/**
 * Specific retry configurations for different operation types
 */
export const RETRY_CONFIGS = {
  // For API calls (OpenAI, LlamaParse, etc.)
  API_CALL: {
    maxAttempts: 3,
    baseDelayMs: 1000,
    backoffMultiplier: 2,
    maxDelayMs: 10000,
  },

  // For database operations
  DATABASE: {
    maxAttempts: 2,
    baseDelayMs: 500,
    backoffMultiplier: 2,
    maxDelayMs: 2000,
  },

  // For file operations
  FILE_OPERATION: {
    maxAttempts: 3,
    baseDelayMs: 2000,
    backoffMultiplier: 2,
    maxDelayMs: 15000,
  },
} as const;
