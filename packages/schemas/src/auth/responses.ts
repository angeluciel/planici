import { z } from "zod";
import { ProfileSchema } from "./profile.js";
import type { AuthUserSchema } from "./user.js";

export { AuthUserSchema } from "./user.js";

/**
 * what POST /auth/login, register and refresh return.
 *
 * The tokens will be handed to the BFF (`/api/auth/session`), which
 * puts them in httpOnly cookies */
export const SessionResponseSchema = z.object({
	accessToken: z.string(),
	refreshToken: z.string(),
	expiresIn: z.number().int().positive(),
	// the Profile since SPEC-0011 1.2 (§7): a sign-in carries the preferences
	user: ProfileSchema,
});

// POST /auth/email/verify
export const EmailVerifiedResponseSchema = z.object({
	emailVerificationToken: z.string(),
	expiresIn: z.number().int().positive(),
});

// GET /auth/availability
export const AvailabilityResponseSchema = z.object({
	available: z.boolean(),
});

// GET /auth/me
export const MeResponseSchema = ProfileSchema;

export type AuthUser = z.infer<typeof AuthUserSchema>;
export type SessionResponse = z.infer<typeof SessionResponseSchema>;
export type EmailVerifiedResponse = z.infer<typeof EmailVerifiedResponseSchema>;
export type AvailabilityResponse = z.infer<typeof AvailabilityResponseSchema>;
export type MeResponse = z.infer<typeof MeResponseSchema>;
