"use client";

import type { TimeFormat } from "@planici/schemas";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import { useWideNav } from "@/hooks/use-media-query";
import { defaultHour12 } from "@/lib/agenda/time-format";
import { usePreferenceActions, useRequiredProfile } from "@/lib/profile";
import { PageHeader } from "../../_components/page-header";
import { PreferenceOptions } from "../../_components/preference-options";
import { BackLink } from "../../_components/profile-nav";
import {
	LoadError,
	LoadingNote,
	RowPlaceholder,
} from "../../_components/profile-states";

// Formato de hora (SPEC-0011 §4.5 step 4).
export default function TimeFormatPage() {
	const t = useTranslations("profile");
	const locale = useLocale();
	const wide = useWideNav();
	const { state, reload } = useRequiredProfile();
	const { timeFormat, chooseTimeFormat } = usePreferenceActions();
	const titleId = useId();

	return (
		<section className="flex flex-col gap-8">
			<PageHeader
				id={titleId}
				title={t("timeFormat.title")}
				subtitle={t("timeFormat.subtitle")}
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
				<PreferenceOptions<TimeFormat>
					legend={t("timeFormat.title")}
					value={timeFormat}
					onChange={(next) => void chooseTimeFormat(next)}
					options={[
						{
							value: "auto",
							label: t("timeFormat.auto"),
							hint: t("timeFormat.autoHint", {
								example: defaultHour12(locale) ? "2:30 PM" : "14:30",
							}),
						},
						{
							value: "24h",
							label: t("timeFormat.h24"),
							hint: t("timeFormat.h24Hint"),
						},
						{
							value: "12h",
							label: t("timeFormat.h12"),
							hint: t("timeFormat.h12Hint"),
						},
					]}
				/>
			)}
		</section>
	);
}
