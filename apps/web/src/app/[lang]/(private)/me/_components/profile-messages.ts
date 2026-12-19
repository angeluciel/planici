"use client";

import { useTranslations } from "next-intl";
import { useFieldError } from "@/lib/form";

// The text of an error key as the profile dialogs show it: the Figma wording of
// the profile.validation.* keys where the frames differ from the shared copy
// (SPEC-0011 §8), the shared validation.* copy otherwise.
export function useProfileMessage() {
	const t = useTranslations("profile.validation");
	const fieldError = useFieldError();

	return (key: string): string => {
		switch (key) {
			case "name.max":
			case "surname.max":
				return t("max80");
			case "slug.max":
				return t("max48");
			case "phone.invalid":
				return t("phoneInvalid");
			case "email.taken":
				return t("emailTaken");
			case "currentPassword.invalid":
				return t("passwordWrong");
			case "code.expired":
				return t("codeExpired");
			default:
				return fieldError(key) ?? fieldError("unexpected") ?? key;
		}
	};
}
