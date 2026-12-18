import { z } from "zod";

export const EmailSchema = z
	.string({ error: "email.required" })
	.trim()
	.min(1, { error: "email.required" })
	.pipe(z.email({ error: "email.invalid" }))
	.transform((email) => email.toLowerCase());

// The languages the product speaks; the same list as `locales` in @planici/i18n.
export const LocaleSchema = z.enum(["pt-BR", "en-US"], { error: "locale.invalid" });

export type LocaleInput = z.infer<typeof LocaleSchema>;
