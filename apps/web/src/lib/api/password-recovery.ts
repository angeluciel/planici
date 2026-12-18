import {
	ForgotPasswordSchema,
	type LocaleInput,
	ResetPasswordSchema,
} from "@planici/schemas";
import { type ApiFailure, apiFailure, authClient } from "./client";

export type PasswordRecoveryResult = { ok: true } | ApiFailure;

export async function requestPasswordReset(
	email: string,
	locale: LocaleInput,
): Promise<PasswordRecoveryResult> {
	try {
		const body = ForgotPasswordSchema.parse({ email, locale });
		await authClient.post("/password/forgot", body);
		return { ok: true };
	} catch (error) {
		return apiFailure(error);
	}
}

export async function resetPassword(
	token: string,
	password: string,
): Promise<PasswordRecoveryResult> {
	try {
		const body = ResetPasswordSchema.parse({ token, password });
		await authClient.post("/password/reset", body);
		return { ok: true };
	} catch (error) {
		return apiFailure(error);
	}
}
