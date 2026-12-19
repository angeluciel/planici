import { z } from "zod";
import { EmailSchema, LocaleSchema } from "../common.js";
import { isPhoneOfCountry, PhoneCountrySchema, PhoneNumberSchema } from "./phone.js";
import { CreateUser } from "./register.js";
import { CodeSchema } from "./requests.js";
import { AuthUserSchema } from "./user.js";

// SPEC-0011 §7

export const THEMES = ["system", "light", "dark"] as const;
export const TIME_FORMATS = ["auto", "24h", "12h"] as const;

export const ThemeSchema = z.enum(THEMES, { error: "theme.invalid" });
export const TimeFormatSchema = z.enum(TIME_FORMATS, { error: "timeFormat.invalid" });
export const PreferredLanguageSchema = z.enum(LocaleSchema.options, { error: "language.invalid" });

export const PreferencesSchema = z.object({
	language: PreferredLanguageSchema.nullable(),
	theme: ThemeSchema,
	timeFormat: TimeFormatSchema,
});

export const DEFAULT_PREFERENCES: Preferences = { language: null, theme: "system", timeFormat: "auto" };

/** The stored jsonb (`{}` for an account that chose nothing) with R15's defaults filled in. */
export function toPreferences(raw: unknown): Preferences {
	const stored = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
	const pick = <T>(schema: z.ZodType<T>, value: unknown, fallback: T): T => {
		const parsed = schema.safeParse(value);
		return parsed.success ? parsed.data : fallback;
	};
	return {
		language: pick(PreferredLanguageSchema.nullable(), stored.language ?? null, null),
		theme: pick(ThemeSchema, stored.theme, DEFAULT_PREFERENCES.theme),
		timeFormat: pick(TimeFormatSchema, stored.timeFormat, DEFAULT_PREFERENCES.timeFormat),
	};
}

export const CountryCodeSchema = z.string().regex(/^[A-Z]{2}$/);

// GET /auth/me, the profile updates, and the session `user` (§7 as amended in 1.2)
export const ProfileSchema = AuthUserSchema.extend({
	hasPassword: z.boolean(),
	createdAt: z.iso.datetime({ offset: true }),
	preferences: PreferencesSchema,
	phone: z.string().nullable(),
	createdCountry: CountryCodeSchema.nullable(),
});

// PATCH /auth/me
export const UpdateProfileSchema = z.object({
	name: CreateUser.shape.name,
	surname: CreateUser.shape.surname,
	slug: CreateUser.shape.slug,
});

// PATCH /auth/me/preferences: any of the three, at least one (R15)
export const UpdatePreferencesSchema = z
	.object({
		language: PreferredLanguageSchema.optional(),
		theme: ThemeSchema.optional(),
		timeFormat: TimeFormatSchema.optional(),
	})
	.refine((body) => body.language !== undefined || body.theme !== undefined || body.timeFormat !== undefined, {
		message: "preferences.required",
	});

// PATCH /auth/me/phone: null or blank removes (R18). `country` is the "País" chosen in
// the dialog; when sent, the number must belong to it, not only to its dialing code.
export const UpdatePhoneSchema = z
	.object({
		phone: z.preprocess(
			(value) => (typeof value === "string" && value.trim() === "" ? null : value),
			PhoneNumberSchema.nullable(),
		),
		country: PhoneCountrySchema.optional(),
	})
	.superRefine((body, ctx) => {
		if (body.phone !== null && body.country !== undefined && !isPhoneOfCountry(body.phone, body.country)) {
			ctx.addIssue({ code: "custom", message: "phone.invalid", path: ["phone"] });
		}
	});

// POST /auth/me/email/code
export const RequestEmailChangeSchema = z.object({
	email: EmailSchema,
	currentPassword: z.string({ error: "currentPassword.required" }).min(1, { error: "currentPassword.required" }),
	locale: LocaleSchema.optional(),
});

// POST /auth/me/email
export const ConfirmEmailChangeSchema = z.object({
	email: EmailSchema,
	code: CodeSchema,
});

export type Theme = z.infer<typeof ThemeSchema>;
export type TimeFormat = z.infer<typeof TimeFormatSchema>;
export type PreferredLanguage = z.infer<typeof PreferredLanguageSchema>;
export type Preferences = z.infer<typeof PreferencesSchema>;
export type Profile = z.infer<typeof ProfileSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
export type UpdatePreferencesInput = z.infer<typeof UpdatePreferencesSchema>;
export type UpdatePhoneInput = z.infer<typeof UpdatePhoneSchema>;
export type RequestEmailChangeInput = z.infer<typeof RequestEmailChangeSchema>;
export type ConfirmEmailChangeInput = z.infer<typeof ConfirmEmailChangeSchema>;
