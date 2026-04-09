import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { ZodSchema, ZodError, ZodIssue } from "zod";

/**
 * Validation context for enhanced error messages
 */
interface ValidationContext {
  type: string;
  metatype?: string;
  data?: string;
}

/**
 * Formatted validation error
 */
interface FormattedError {
  field: string;
  message: string;
  code: string;
  path: (string | number)[];
  received?: unknown;
  expected?: string;
}

/**
 * Zod Validation Pipe
 *
 * Provides request validation using Zod schemas:
 * - Automatic schema detection from DTOs
 * - Detailed error transformation
 * - Support for nested object validation
 * - Query, body, and param validation
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  private readonly logger = new Logger("ValidationPipe");

  constructor(private readonly schema?: ZodSchema) {}

  /**
   * Transform and validate incoming data
   */
  async transform(
    value: unknown,
    metadata: ArgumentMetadata,
  ): Promise<unknown> {
    // Skip validation for certain types
    if (this.shouldSkipValidation(value, metadata)) {
      return value;
    }

    // Get schema from constructor or metatype
    const schema = this.schema || this.getSchemaFromMetatype(metadata.metatype);

    if (!schema) {
      return value;
    }

    try {
      // Parse and validate
      const validatedData = await schema.parseAsync(value);
      return validatedData;
    } catch (error) {
      if (error instanceof ZodError) {
        const context = this.buildContext(metadata);
        const formattedErrors = this.formatZodErrors(error, context);

        this.logger.warn({
          type: "validation-failed",
          context,
          errorCount: formattedErrors.length,
          errors: formattedErrors,
        });

        throw new BadRequestException({
          message: "Validation failed",
          validationErrors: formattedErrors,
        });
      }

      throw error;
    }
  }

  /**
   * Check if validation should be skipped
   */
  private shouldSkipValidation(
    value: unknown,
    metadata: ArgumentMetadata,
  ): boolean {
    // Skip primitive types
    if (value === null || value === undefined) {
      return true;
    }

    // Skip if no metatype
    if (!metadata.metatype) {
      return true;
    }

    // Skip native JavaScript types
    const nativeTypes = [String, Boolean, Number, Array, Object];
    if (nativeTypes.includes(metadata.metatype as typeof String)) {
      return true;
    }

    return false;
  }

  /**
   * Extract Zod schema from DTO metatype
   */
  private getSchemaFromMetatype(metatype?: unknown): ZodSchema | undefined {
    if (!metatype || typeof metatype !== "function") {
      return undefined;
    }

    // Check for static schema property
    const dto = metatype as { schema?: ZodSchema };
    if (dto.schema && typeof dto.schema.parse === "function") {
      return dto.schema;
    }

    return undefined;
  }

  /**
   * Build validation context for error messages
   */
  private buildContext(metadata: ArgumentMetadata): ValidationContext {
    return {
      type: metadata.type,
      metatype: metadata.metatype?.name,
      data: metadata.data,
    };
  }

  /**
   * Format Zod errors into structured format
   */
  private formatZodErrors(
    error: ZodError,
    context: ValidationContext,
  ): FormattedError[] {
    return error.errors.map((issue) => this.formatIssue(issue, context));
  }

  /**
   * Format individual Zod issue
   */
  private formatIssue(
    issue: ZodIssue,
    context: ValidationContext,
  ): FormattedError {
    const field = this.buildFieldPath(issue.path, context);

    const formattedError: FormattedError = {
      field,
      message: this.enhanceMessage(issue, field),
      code: issue.code,
      path: issue.path,
    };

    // Add type-specific details
    if ("received" in issue) {
      formattedError.received = (issue as { received?: unknown }).received;
    }

    if ("expected" in issue) {
      formattedError.expected = String(
        (issue as { expected?: unknown }).expected,
      );
    }

    return formattedError;
  }

  /**
   * Build field path from Zod path array
   */
  private buildFieldPath(
    path: (string | number)[],
    context: ValidationContext,
  ): string {
    if (path.length === 0) {
      return context.data || "root";
    }

    return path
      .map((segment, index) => {
        if (typeof segment === "number") {
          return `[${segment}]`;
        }
        return index === 0 ? segment : `.${segment}`;
      })
      .join("");
  }

  /**
   * Enhance error message with context
   */
  private enhanceMessage(issue: ZodIssue, field: string): string {
    const baseMessage = issue.message;

    // Add field context if not already present
    if (!baseMessage.toLowerCase().includes(field.toLowerCase())) {
      return `${field}: ${baseMessage}`;
    }

    return baseMessage;
  }
}

/**
 * Factory function for creating validation pipe with schema
 */
export function createValidationPipe(schema: ZodSchema): ZodValidationPipe {
  return new ZodValidationPipe(schema);
}

/**
 * Decorator for applying Zod schema validation to controller methods
 */
export function UseZodValidation(schema: ZodSchema): MethodDecorator {
  return (
    target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) => {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: unknown[]) {
      // Validate first argument (typically request body)
      if (args.length > 0 && args[0] !== undefined) {
        const pipe = new ZodValidationPipe(schema);
        args[0] = await pipe.transform(args[0], {
          type: "body",
          metatype: undefined,
          data: undefined,
        });
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
