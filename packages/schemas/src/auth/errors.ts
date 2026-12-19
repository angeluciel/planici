/**
 * Error codes the API returns in { error, field? }
 *
 * They're i18n keys the web app reads
 * */

export const AUTH_ERROR_CODES = [
	// account
	"email.taken",
	"slug.taken",
	"credentials.invalid",
	"account.locked",
	"account.inactive",
	"account.no-password",

	// email verification
	"code.invalid",
	"code.expired",
	"code.attempts",
	"code.rate-limited",

	// signed tokens (email proof, password reset, refresh)
	"token.invalid",
	"token.expired",
	"session.expired",

	// google
	"google.unavailable",
	"google.invalid",

	// fallback
	"unexpected",

	// legal documents' acceptance (SPEC-0013 §6)
	"terms.outdated",
	"privacy.outdated",
	"termsVersion.required",
	"privacyVersion.required",

	// password recovery (SPEC-0012 §6)
	"locale.invalid",

	// profile (SPEC-0011 §6)
	"name.max",
	"surname.max",
	"slug.max",
	"currentPassword.required",
	"currentPassword.invalid",
	"email.unchanged",
	"preferences.required",
	"language.invalid",
	"theme.invalid",
	"timeFormat.invalid",
	"phone.invalid",
] as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];
export type ApiErrorBody = {
	error: AuthErrorCode | (string & {});
	field?: string;
	// documented extra fields (SPEC-0011 §7, api-convention "Extra fields")
	remainingAttempts?: number;
	retryAfterMinutes?: number;
};
