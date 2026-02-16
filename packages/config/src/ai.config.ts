import { z } from "zod";

/**
 * Z.AI API Configuration Schema
 * Settings for the AI inference service
 */
export const aiConfigSchema = z.object({
  /** Z.AI API key - required in production */
  ZAI_API_KEY: z.string().min(1, "ZAI_API_KEY is required").optional(),

  /** Z.AI API base URL */
  ZAI_API_URL: z
    .string()
    .url("ZAI_API_URL must be a valid URL")
    .default("https://api.z.ai/v1"),

  /** Default model for inference */
  ZAI_MODEL: z.string().min(1).default("glm-4.7"),

  /** Agent operation timeout in milliseconds */
  ZAI_AGENT_TIMEOUT: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(10000).max(600000))
    .default("120000"), // 2 minutes

  /** Maximum tokens for response generation */
  ZAI_MAX_TOKENS: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(256).max(32768))
    .default("4096"),

  /** Temperature for response generation (0.0 - 2.0) */
  ZAI_TEMPERATURE: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(0).max(2))
    .default("0.7"),

  /** Top-p nucleus sampling parameter */
  ZAI_TOP_P: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(0).max(1))
    .default("0.95"),

  /** Frequency penalty for response diversity */
  ZAI_FREQUENCY_PENALTY: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(-2).max(2))
    .default("0"),

  /** Presence penalty for topic diversity */
  ZAI_PRESENCE_PENALTY: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(-2).max(2))
    .default("0"),

  /** Maximum retries for failed API calls */
  ZAI_MAX_RETRIES: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(0).max(10))
    .default("3"),

  /** Base delay for exponential backoff (ms) */
  ZAI_RETRY_DELAY: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(100).max(10000))
    .default("1000"),

  /** Enable streaming responses */
  ZAI_STREAMING_ENABLED: z
    .string()
    .transform((val) => val === "true" || val === "1")
    .default("true"),

  /** Rate limit: requests per minute */
  ZAI_RATE_LIMIT_RPM: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(10000))
    .default("60"),

  /** Rate limit: tokens per minute */
  ZAI_RATE_LIMIT_TPM: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1000).max(10000000))
    .default("100000"),
});

export type AIConfig = z.infer<typeof aiConfigSchema>;

/**
 * Parse and validate AI configuration from environment
 */
export function loadAIConfig(env: NodeJS.ProcessEnv = process.env): AIConfig {
  const nodeEnv = env["NODE_ENV"] ?? "development";

  // API key is required in production
  if (nodeEnv === "production" && !env["ZAI_API_KEY"]) {
    throw new Error("ZAI_API_KEY is required in production environment");
  }

  const result = aiConfigSchema.safeParse({
    ZAI_API_KEY: env["ZAI_API_KEY"],
    ZAI_API_URL: env["ZAI_API_URL"],
    ZAI_MODEL: env["ZAI_MODEL"],
    ZAI_AGENT_TIMEOUT: env["ZAI_AGENT_TIMEOUT"],
    ZAI_MAX_TOKENS: env["ZAI_MAX_TOKENS"],
    ZAI_TEMPERATURE: env["ZAI_TEMPERATURE"],
    ZAI_TOP_P: env["ZAI_TOP_P"],
    ZAI_FREQUENCY_PENALTY: env["ZAI_FREQUENCY_PENALTY"],
    ZAI_PRESENCE_PENALTY: env["ZAI_PRESENCE_PENALTY"],
    ZAI_MAX_RETRIES: env["ZAI_MAX_RETRIES"],
    ZAI_RETRY_DELAY: env["ZAI_RETRY_DELAY"],
    ZAI_STREAMING_ENABLED: env["ZAI_STREAMING_ENABLED"],
    ZAI_RATE_LIMIT_RPM: env["ZAI_RATE_LIMIT_RPM"],
    ZAI_RATE_LIMIT_TPM: env["ZAI_RATE_LIMIT_TPM"],
  });

  if (!result.success) {
    const errors = result.error.format();
    throw new Error(
      `Invalid AI configuration:\n${JSON.stringify(errors, null, 2)}`,
    );
  }

  return result.data;
}

/** Get AI model parameters for API calls */
export function getModelParameters(config: AIConfig) {
  return {
    model: config.ZAI_MODEL,
    max_tokens: config.ZAI_MAX_TOKENS,
    temperature: config.ZAI_TEMPERATURE,
    top_p: config.ZAI_TOP_P,
    frequency_penalty: config.ZAI_FREQUENCY_PENALTY,
    presence_penalty: config.ZAI_PRESENCE_PENALTY,
    stream: config.ZAI_STREAMING_ENABLED,
  };
}

/** Calculate exponential backoff delay */
export function getRetryDelay(config: AIConfig, attempt: number): number {
  return Math.min(
    config.ZAI_RETRY_DELAY * Math.pow(2, attempt),
    30000, // Max 30 seconds
  );
}
