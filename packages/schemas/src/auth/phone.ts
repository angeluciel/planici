import {
	AsYouType,
	type CountryCode,
	getCountries,
	getCountryCallingCode,
	isSupportedCountry,
	parsePhoneNumberWithError,
} from "libphonenumber-js";
import { z } from "zod";

// SPEC-0011 R18. The only importer of libphonenumber-js: the web app reaches it
// through these helpers, so the dependency lives in this package alone.

export type PhoneCountry = { code: CountryCode; dialingCode: string };

export const DEFAULT_PHONE_COUNTRY: CountryCode = "BR";

/** Every country the numbering metadata knows, with its dialing code ("55"). */
export function phoneCountries(): PhoneCountry[] {
	return getCountries().map((code) => ({
		code,
		dialingCode: getCountryCallingCode(code),
	}));
}

/** The E.164 form ("+5511912345678") of a number written with its "+" dialing code, or null when invalid. */
export function toE164(value: string): string | null {
	try {
		const parsed = parsePhoneNumberWithError(value);
		return parsed.isValid() ? parsed.number : null;
	} catch {
		return null;
	}
}

/** A stored E.164 number in international writing: "+55 11 91234-5678" (§4.1), the national grouping kept. */
export function formatPhoneInternational(e164: string): string {
	try {
		const parsed = parsePhoneNumberWithError(e164);
		const national = parsed.formatNational().replace(/[()]/g, "").trim();
		return `+${parsed.countryCallingCode} ${national}`;
	} catch {
		return e164;
	}
}

/** The national part as the user types it, for `country`. */
export function formatPhoneAsYouType(country: CountryCode, value: string): string {
	return new AsYouType(country).input(value);
}

/** The full number for `country` and its national part, as the request sends it. */
export function joinPhone(country: CountryCode, national: string): string {
	return `+${getCountryCallingCode(country)} ${national.trim()}`;
}

/**
 * Whether a valid number belongs to `country` (R18: "a valid number for the chosen country").
 * Countries sharing a dialing code (+1 US/CA, +7 RU/KZ) are told apart by the number itself.
 */
export function isPhoneOfCountry(value: string, country: string): boolean {
	try {
		const parsed = parsePhoneNumberWithError(value);
		return parsed.isValid() && parsed.country === country;
	} catch {
		return false;
	}
}

/** The country and national digits of a stored E.164 number, for opening the dialog. */
export function splitPhone(e164: string): { country: CountryCode; national: string } | null {
	try {
		const parsed = parsePhoneNumberWithError(e164);
		return parsed.country ? { country: parsed.country, national: parsed.formatNational() } : null;
	} catch {
		return null;
	}
}

// A number written with its "+" dialing code; spaces, hyphens and brackets are ignored. Output: E.164.
export const PhoneNumberSchema = z.string({ error: "phone.invalid" }).transform((value, ctx) => {
	const e164 = toE164(value);
	if (e164 === null) {
		ctx.addIssue({ code: "custom", message: "phone.invalid" });
		return z.NEVER;
	}
	return e164;
});

// A country of the "País" select: one the numbering metadata knows.
export const PhoneCountrySchema = z
	.string({ error: "phone.invalid" })
	.refine((value) => isSupportedCountry(value), { message: "phone.invalid" })
	.transform((value) => value as CountryCode);
