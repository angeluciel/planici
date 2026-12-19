"use client";

import { ChevronRightIcon, ClockIcon, MoonIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { useWideNav } from "@/hooks/use-media-query";
import { Link } from "@/i18n/navigation";
import { useRequiredProfile } from "@/lib/profile";
import { PageHeader } from "../_components/page-header";
import { BackLink } from "../_components/profile-nav";
import {
	LoadError,
	LoadingNote,
	RowPlaceholder,
} from "../_components/profile-states";

// Preferências (SPEC-0011 §4.5 step 2): the rows Aparência and Formato de hora.
export default function PreferencesPage() {
	const t = useTranslations("profile");
	const wide = useWideNav();
	const { state, reload } = useRequiredProfile();
	const titleId = useId();

	const rows = [
		{
			href: "/@me/preferences/appearance",
			Icon: MoonIcon,
			title: t("appearance.title"),
			hint: t("appearance.hint"),
		},
		{
			href: "/@me/preferences/time-format",
			Icon: ClockIcon,
			title: t("timeFormat.title"),
			hint: t("timeFormat.hint"),
		},
	] as const;

	return (
		<section className="flex flex-col gap-8">
			<PageHeader
				id={titleId}
				title={t("preferences.title")}
				subtitle={t("preferences.subtitle")}
				back={
					wide ? undefined : <BackLink href="/@me" label={t("nav.title")} />
				}
			/>
			{state.status === "error" && <LoadError onRetry={reload} />}
			{state.status === "loading" && (
				<>
					<LoadingNote />
					<ul className="flex flex-col gap-4">
						{rows.map(({ href }) => (
							<li key={href}>
								<RowPlaceholder />
							</li>
						))}
					</ul>
				</>
			)}
			{state.status === "ready" && (
				<ul aria-labelledby={titleId} className="flex flex-col gap-4">
					{rows.map(({ href, Icon, title, hint }) => (
						<li key={href}>
							<Link
								href={href}
								className="flex items-center gap-4 rounded-md p-3 hover:bg-surface-hovered active:bg-surface-pressed focus-visible:outline-2 focus-visible:outline-border-focused"
							>
								<Icon
									aria-hidden="true"
									className="size-6 shrink-0 text-icon"
								/>
								<span className="flex min-w-0 flex-1 flex-col">
									<span className="font-body-lg font-bold text-text-bold">
										{title}
									</span>
									<span className="font-body-md text-text-secondary">
										{hint}
									</span>
								</span>
								<ChevronRightIcon
									aria-hidden="true"
									className="size-6 shrink-0 text-icon"
								/>
							</Link>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
