import { z } from "zod";

/**
 * Zod schema for login request validation
 */
export const LoginDtoSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .min(1, "Email is required")
    .max(255, "Email must be at most 255 characters"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password must be at most 128 characters"),
});

/**
 * Login request DTO
 */
export type LoginDto = z.infer<typeof LoginDtoSchema>;

/**
 * Validates login request data
 * @param data - Raw input data to validate
 * @returns Validated LoginDto
 * @throws ZodError if validation fails
 */
export function validateLoginDto(data: unknown): LoginDto {
  return LoginDtoSchema.parse(data);
}

/**
 * Safely validates login request data
 * @param data - Raw input data to validate
 * @returns Result object with success status and data or error
 */
export function safeValidateLoginDto(
  data: unknown,
): z.SafeParseReturnType<unknown, LoginDto> {
  return LoginDtoSchema.safeParse(data);
}
