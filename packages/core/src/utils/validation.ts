import { z, ZodError, ZodSchema, ZodType } from "zod";

/**
 * UUID v4 schema with proper format validation
 */
export const UUIDSchema = z
  .string()
  .uuid()
  .refine(
    (val) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        val,
      ),
    { message: "Invalid UUID v4 format" },
  );

/**
 * Email schema with additional validation
 */
export const EmailSchema = z
  .string()
  .email()
  .min(5)
  .max(254)
  .transform((val) => val.toLowerCase().trim());

/**
 * Password schema with security requirements
 * - Minimum 8 characters
 * - At least one number
 * - At least one special character
 */
export const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must not exceed 128 characters")
  .refine((val) => /[0-9]/.test(val), {
    message: "Password must contain at least one number",
  })
  .refine((val) => /[^a-zA-Z0-9]/.test(val), {
    message: "Password must contain at least one special character",
  });

/**
 * Slug schema for URL-safe identifiers
 */
export const SlugSchema = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format")
  .transform((val) => val.toLowerCase());

/**
 * URL schema with protocol validation
 */
export const URLSchema = z
  .string()
  .url()
  .refine((val) => val.startsWith("http://") || val.startsWith("https://"), {
    message: "URL must start with http:// or https://",
  });

/**
 * Phone number schema (international format)
 */
export const PhoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format (E.164)");

/**
 * ISO date string schema
 */
export const ISODateSchema = z
  .string()
  .refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid ISO date string",
  })
  .transform((val) => new Date(val));

/**
 * Positive integer schema
 */
export const PositiveIntSchema = z.number().int().positive();

/**
 * Non-negative integer schema
 */
export const NonNegativeIntSchema = z.number().int().nonnegative();

/**
 * Percentage schema (0-100)
 */
export const PercentageSchema = z.number().min(0).max(100);

/**
 * Confidence score schema (0-1)
 */
export const ConfidenceSchema = z.number().min(0).max(1);

/**
 * Validation result type
 */
export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: Array<{
    path: string;
    message: string;
    code: string;
  }>;
}

/**
 * Validate data against a schema and throw on error
 * @throws {ValidationError} if validation fails
 */
export function validateOrThrow<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    const errors = formatZodErrors(result.error);
    throw new ValidationError("Validation failed", errors);
  }

  return result.data;
}

/**
 * Validate data against a schema and return result
 */
export function validate<T>(
  schema: ZodSchema<T>,
  data: unknown,
): ValidationResult<T> {
  const result = schema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      errors: formatZodErrors(result.error),
    };
  }

  return {
    success: true,
    data: result.data,
  };
}

/**
 * Parse partial data for updates (makes all fields optional)
 * Works with ZodObject schemas to create partial versions
 */
export function parsePartial<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  data: unknown,
): Partial<z.infer<z.ZodObject<T>>> {
  const partialSchema = schema.partial();
  return validateOrThrow(partialSchema, data);
}

/**
 * Validate and transform data, returning null on failure
 */
export function tryParse<T>(schema: ZodSchema<T>, data: unknown): T | null {
  const result = schema.safeParse(data);
  return result.success ? result.data : null;
}

/**
 * Check if data matches a schema (type guard)
 */
export function isValid<T>(schema: ZodSchema<T>, data: unknown): data is T {
  return schema.safeParse(data).success;
}

/**
 * Format Zod errors into a consistent structure
 */
export function formatZodErrors(
  error: ZodError,
): Array<{ path: string; message: string; code: string }> {
  return error.errors.map((err) => ({
    path: err.path.join("."),
    message: err.message,
    code: err.code,
  }));
}

/**
 * Create a schema that validates an array of unique items
 */
export function uniqueArray<T extends ZodType>(
  itemSchema: T,
  keyFn?: (item: z.infer<T>) => string,
): z.ZodEffects<z.ZodArray<T>> {
  return z.array(itemSchema).refine(
    (items) => {
      const keys = items.map((item) =>
        keyFn ? keyFn(item) : JSON.stringify(item),
      );
      return new Set(keys).size === keys.length;
    },
    { message: "Array items must be unique" },
  );
}

/**
 * Create a schema that validates non-empty arrays
 */
export function nonEmptyArray<T extends ZodType>(
  itemSchema: T,
): z.ZodArray<T, "atleastone"> {
  return z.array(itemSchema).nonempty();
}

/**
 * Create a schema that validates optional but non-empty strings
 */
export const optionalNonEmptyString = z
  .string()
  .optional()
  .transform((val) => (val === "" ? undefined : val));

/**
 * Validation error class
 */
export class ValidationError extends Error {
  public readonly errors: Array<{
    path: string;
    message: string;
    code: string;
  }>;
  public readonly statusCode = 400;
  public readonly code = "VALIDATION_ERROR";

  constructor(
    message: string,
    errors: Array<{ path: string; message: string; code: string }>,
  ) {
    super(message);
    this.name = "ValidationError";
    this.errors = errors;
  }

  /**
   * Get formatted error message with all validation errors
   */
  getDetailedMessage(): string {
    const errorList = this.errors
      .map((e) => `  - ${e.path}: ${e.message}`)
      .join("\n");
    return `${this.message}:\n${errorList}`;
  }

  /**
   * Convert to plain object for JSON serialization
   */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      errors: this.errors,
    };
  }
}

/**
 * Coerce string to boolean
 */
export const StringToBooleanSchema = z
  .string()
  .transform((val) => val === "true" || val === "1");

/**
 * Coerce string to number
 */
export const StringToNumberSchema = z
  .string()
  .transform((val) => parseFloat(val))
  .refine((val) => !isNaN(val), { message: "Invalid number" });

/**
 * Coerce string to integer
 */
export const StringToIntSchema = z
  .string()
  .transform((val) => parseInt(val, 10))
  .refine((val) => !isNaN(val), { message: "Invalid integer" });

/**
 * Sanitize string input (trim and normalize whitespace)
 */
export const SanitizedStringSchema = z
  .string()
  .transform((val) => val.trim().replace(/\s+/g, " "));

/**
 * JSON string schema that parses to object
 */
export const JSONStringSchema = z.string().transform((val, ctx) => {
  try {
    return JSON.parse(val);
  } catch {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Invalid JSON string",
    });
    return z.NEVER;
  }
});

/**
 * Validate that a date is in the future
 */
export const FutureDateSchema = z.coerce
  .date()
  .refine((date) => date > new Date(), {
    message: "Date must be in the future",
  });

/**
 * Validate that a date is in the past
 */
export const PastDateSchema = z.coerce
  .date()
  .refine((date) => date < new Date(), { message: "Date must be in the past" });

/**
 * Create a date range validation schema
 */
export function createDateRangeSchema(minDate?: Date, maxDate?: Date) {
  let schema = z.coerce.date();

  if (minDate) {
    schema = schema.refine((date) => date >= minDate, {
      message: `Date must be on or after ${minDate.toISOString()}`,
    }) as unknown as z.ZodDate;
  }

  if (maxDate) {
    schema = schema.refine((date) => date <= maxDate, {
      message: `Date must be on or before ${maxDate.toISOString()}`,
    }) as unknown as z.ZodDate;
  }

  return schema;
}
