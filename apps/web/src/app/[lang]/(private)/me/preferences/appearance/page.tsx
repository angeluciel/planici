"use client";

import type { Theme } from "@planici/schemas";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { useWideNav } from "@/hooks/use-media-query";
import { usePreferenceActions, useRequiredProfile } from "@/lib/profile";
import { PageHeader } from "../../_components/page-header";
import { PreferenceOptions } from "../../_components/preference-options";
import { BackLink } from "../../_components/profile-nav";
import {
	LoadError,
	LoadingNote,
	RowPlaceholder,
} from "../../_components/profile-states";

// Aparência (SPEC-0011 §4.5 step 3): the theme applies at once and is stored in the account.
export default function AppearancePage() {
	const t = useTranslations("profile");
	const wide = useWideNav();
	const { state, reload } = useRequiredProfile();
	const { theme, chooseTheme } = usePreferenceActions();
	const titleId = useId();

	return (
		<section className="flex flex-col gap-8">
			<PageHeader
				id={titleId}
				title={t("appearance.title")}
				subtitle={t("appearance.subtitle")}
				back={
					wide ? undefined : (
						<BackLink href="/@me/preferences" label={t("preferences.back")} />
					)
				}
			/>
			{state.status === "error" && <LoadError onRetry={reload} />}
			{state.status === "loading" && (
				<>
					<LoadingNote />
					<div className="flex flex-col gap-4">
						<RowPlaceholder />
						<RowPlaceholder />
						<RowPlaceholder />
					</div>
				</>
			)}
			{state.status === "ready" && (
				<PreferenceOptions<Theme>
					legend={t("appearance.title")}
					value={theme}
					onChange={(next) => void chooseTheme(next)}
					options={[
						{
							value: "system",
							label: t("appearance.system"),
							hint: t("appearance.systemHint"),
							icon: MonitorIcon,
						},
						{
							value: "light",
							label: t("appearance.light"),
							hint: t("appearance.lightHint"),
							icon: SunIcon,
						},
						{
							value: "dark",
							label: t("appearance.dark"),
							hint: t("appearance.darkHint"),
							icon: MoonIcon,
						},
					]}
				/>
			)}
		</section>
	);
}
