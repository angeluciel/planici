import {
	type ConfirmEmailChangeInput,
	type Profile,
	ProfileSchema,
	type RequestEmailChangeInput,
	type UpdatePhoneInput,
	type UpdatePreferencesInput,
	type UpdateProfileInput,
} from "@planici/schemas";
import axios from "axios";
import { type ApiFailure, apiFailure, sessionClient } from "./client";

// SPEC-0011: the profile calls of the BFF (`/api/auth/me...`). A 401 renews the
// session once before failing, as every call of the session client does.

// The documented extra fields of an error body (SPEC-0011 §7).
export type ProfileFailure = ApiFailure & {
	remainingAttempts?: number;
	retryAfterMinutes?: number;
};

export type ProfileResult = { ok: true; profile: Profile } | ProfileFailure;
export type RequestCodeResult = { ok: true } | ProfileFailure;

function number(value: unknown): number | undefined {
	return typeof value === "number" && Number.isFinite(value)
		? value
		: undefined;
}

function failure(error: unknown): ProfileFailure {
	const base = apiFailure(error);
	if (!axios.isAxiosError(error)) return base;

	const data = error.response?.data as Record<string, unknown> | undefined;
	const remainingAttempts = number(data?.remainingAttempts);
	const retryAfterMinutes = number(data?.retryAfterMinutes);
	return {
		...base,
		...(remainingAttempts === undefined ? {} : { remainingAttempts }),
		...(retryAfterMinutes === undefined ? {} : { retryAfterMinutes }),
	};
}

async function profileCall(
	call: () => Promise<{ data: unknown }>,
): Promise<ProfileResult> {
	try {
		const response = await call();
		return { ok: true, profile: ProfileSchema.parse(response.data) };
	} catch (error) {
		return failure(error);
	}
}

export const getProfile = () => profileCall(() => sessionClient.get("/me"));

export const updateProfile = (input: UpdateProfileInput) =>
	profileCall(() => sessionClient.patch("/me", input));

export const updatePreferences = (input: UpdatePreferencesInput) =>
	profileCall(() => sessionClient.patch("/me/preferences", input));

export const updatePhone = (input: UpdatePhoneInput) =>
	profileCall(() => sessionClient.patch("/me/phone", input));

export async function requestEmailChange(
	input: RequestEmailChangeInput,
): Promise<RequestCodeResult> {
	try {
		await sessionClient.post("/me/email/code", input);
		return { ok: true };
	} catch (error) {
		return failure(error);
	}
}

export const confirmEmailChange = (input: ConfirmEmailChangeInput) =>
	profileCall(() => sessionClient.post("/me/email", input));
