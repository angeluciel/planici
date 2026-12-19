import { z } from "zod";
import { EmailSchema } from "../common.js";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_HAS_NUMBER = /\d/;
export const PASSWORD_HAS_SYMBOL = /[^A-Za-z0-9]/;

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// SPEC-0011 §9 Q9: the same maximums in registration and in the profile
export const NAME_MAX_LENGTH = 80;
export const SURNAME_MAX_LENGTH = 80;
export const SLUG_MAX_LENGTH = 48;

export const CreateUser = z.object({
	email: EmailSchema,
	name: z
		.string({ error: "name.required" })
		.trim()
		.min(1, { error: "name.required" })
		.max(NAME_MAX_LENGTH, { error: "name.max" }),
	surname: z
		.string({ error: "surname.required" })
		.trim()
		.min(1, { error: "surname.required" })
		.max(SURNAME_MAX_LENGTH, { error: "surname.max" }),
	password: z
		.string({ error: "password.required" })
		.min(PASSWORD_MIN_LENGTH, { error: "password.min" })
		.regex(PASSWORD_HAS_NUMBER, { error: "password.number" })
		.regex(PASSWORD_HAS_SYMBOL, { error: "password.symbol" }),
	confirmPassword: z.string({ error: "confirmPassword.required" }).min(1, { error: "confirmPassword.required" }),
	slug: z
		.string({ error: "slug.required" })
		.min(1, { error: "slug.required" })
		.max(SLUG_MAX_LENGTH, { error: "slug.max" })
		.regex(SLUG_PATTERN, { error: "slug.pattern" }),
});

export const AccountStepSchema = CreateUser.pick({ email: true });

export const PasswordStepSchema = CreateUser.pick({
	password: true,
	confirmPassword: true,
}).refine((d) => d.password === d.confirmPassword, {
	message: "confirmPassword.mismatch",
	path: ["confirmPassword"],
});

export const TermsStepSchema = z.object({
	acceptedTerms: z.literal(true, { error: "terms.required" }),
	marketingOptIn: z.boolean(),
});

export const ProfileStepSchema = CreateUser.pick({
	name: true,
	surname: true,
	slug: true,
});

export const EMAIL_CODE_LENGTH = 6;
export const EMAIL_CODE_PATTERN = /^\d{6}$/;

export const VerifyEmailStepSchema = z.object({
	code: z
		.string({ error: "code.required" })
		.min(1, { error: "code.requried" })
		.regex(EMAIL_CODE_PATTERN, { error: "code.length" }),
});

export type CreateUserInput = z.infer<typeof CreateUser>;
export type AccountStepValues = z.infer<typeof AccountStepSchema>;
export type PasswordStepValues = z.infer<typeof PasswordStepSchema>;
export type TermsStepValues = z.infer<typeof TermsStepSchema>;
export type ProfileStepValues = z.infer<typeof ProfileStepSchema>;
export type VerifyEmailStepValues = z.infer<typeof VerifyEmailStepSchema>;
