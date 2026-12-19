"use client";

import type { PreferredLanguage } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { usePreferenceActions } from "@/lib/profile";
import { PreferenceOptions } from "./preference-options";
import { ProfileDialog } from "./profile-dialog";

// "Língua preferida" (SPEC-0011 §4.5 step 1): choosing one stores it and shows the
// profile again in it, at the same sub-page.
export function LanguageDialog({
	open,
	onClose,
}: Readonly<{ open: boolean; onClose: () => void }>) {
	const t = useTranslations("profile");
	const { language, chooseLanguage } = usePreferenceActions();

	return (
		<ProfileDialog open={open} onClose={onClose} title={t("language.title")}>
			<PreferenceOptions<PreferredLanguage>
				legend={t("language.title")}
				value={language}
				options={[
					{ value: "pt-BR", label: t("language.ptBR") },
					{ value: "en-US", label: t("language.enUS") },
				]}
				onChange={(next) => {
					void chooseLanguage(next).then((stored) => {
						if (stored) onClose();
					});
				}}
			/>
		</ProfileDialog>
	);
}
