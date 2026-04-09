import { z } from "zod";

/**
 * Password validation regex patterns
 */
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;
const HAS_NUMBER = /\d/;
const HAS_SPECIAL_CHAR = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/;
const HAS_UPPERCASE = /[A-Z]/;
const HAS_LOWERCASE = /[a-z]/;

/**
 * Zod schema for registration request validation
 */
export const RegisterDtoSchema = z
  .object({
    email: z
      .string()
      .email("Invalid email format")
      .min(1, "Email is required")
      .max(255, "Email must be at most 255 characters")
      .transform((val) => val.toLowerCase().trim()),
    password: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
      )
      .max(
        PASSWORD_MAX_LENGTH,
        `Password must be at most ${PASSWORD_MAX_LENGTH} characters`,
      )
      .refine(
        (val) => HAS_NUMBER.test(val),
        "Password must contain at least one number",
      )
      .refine(
        (val) => HAS_SPECIAL_CHAR.test(val),
        "Password must contain at least one special character",
      )
      .refine(
        (val) => HAS_UPPERCASE.test(val),
        "Password must contain at least one uppercase letter",
      )
      .refine(
        (val) => HAS_LOWERCASE.test(val),
        "Password must contain at least one lowercase letter",
      ),
    firstName: z
      .string()
      .min(1, "First name is required")
      .max(100, "First name must be at most 100 characters")
      .transform((val) => val.trim()),
    lastName: z
      .string()
      .min(1, "Last name is required")
      .max(100, "Last name must be at most 100 characters")
      .transform((val) => val.trim()),
    organizationName: z
      .string()
      .min(1, "Organization name must be at least 1 character")
      .max(200, "Organization name must be at most 200 characters")
      .transform((val) => val.trim())
      .optional(),
    inviteCode: z.string().length(32, "Invalid invite code format").optional(),
  })
  .refine((data) => data.organizationName || data.inviteCode, {
    message:
      "Either organizationName (to create new org) or inviteCode (to join existing org) is required",
    path: ["organizationName"],
  })
  .refine((data) => !(data.organizationName && data.inviteCode), {
    message: "Cannot provide both organizationName and inviteCode",
    path: ["inviteCode"],
  });

/**
 * Registration request DTO
 */
export type RegisterDto = z.infer<typeof RegisterDtoSchema>;

/**
 * Validates registration request data
 * @param data - Raw input data to validate
 * @returns Validated RegisterDto
 * @throws ZodError if validation fails
 */
export function validateRegisterDto(data: unknown): RegisterDto {
  return RegisterDtoSchema.parse(data);
}

/**
 * Safely validates registration request data
 * @param data - Raw input data to validate
 * @returns Result object with success status and data or error
 */
export function safeValidateRegisterDto(
  data: unknown,
): z.SafeParseReturnType<unknown, RegisterDto> {
  return RegisterDtoSchema.safeParse(data);
}
