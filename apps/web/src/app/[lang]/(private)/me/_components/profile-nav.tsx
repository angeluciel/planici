"use client";

import {
	ChevronLeftIcon,
	ChevronRightIcon,
	SlidersHorizontalIcon,
	UserIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useBackToApp } from "./layout-context";
import { PageHeader } from "./page-header";

export type Category = "account" | "preferences";

/** The category a profile address belongs to: /@me opens "Conta". */
export function useCategory(): Category {
	const pathname = usePathname();
	return pathname.startsWith("/@me/preferences") ? "preferences" : "account";
}

// The side bar of the profile on wide screens (SPEC-0011 §4.1 step 4): "Voltar ao
// app", the title and the two categories, the current one marked.
export function ProfileNav() {
	const t = useTranslations("profile.nav");
	const back = useBackToApp();
	const current = useCategory();

	const item = (active: boolean) =>
		cn("nav-item", active && "bg-surface-pressed font-medium text-text-bold");

	return (
		<nav
			aria-label={t("title")}
			className="flex w-64 shrink-0 flex-col gap-6 border-r border-border bg-surface px-2 py-6"
		>
			<div className="flex flex-col gap-4 px-1.5">
				<Link href={back} className="nav-item">
					<ChevronLeftIcon aria-hidden="true" className="size-5 shrink-0" />
					{t("back")}
				</Link>
				<p className="font-heading-xs text-text-bold">{t("title")}</p>
			</div>
			<div className="flex flex-col gap-1">
				<Link
					href="/@me/account"
					aria-current={current === "account" ? "page" : undefined}
					className={item(current === "account")}
				>
					<UserIcon aria-hidden="true" className="size-5 shrink-0" />
					{t("account")}
				</Link>
				<Link
					href="/@me/preferences"
					aria-current={current === "preferences" ? "page" : undefined}
					className={item(current === "preferences")}
				>
					<SlidersHorizontalIcon
						aria-hidden="true"
						className="size-5 shrink-0"
					/>
					{t("preferences")}
				</Link>
			</div>
		</nav>
	);
}

// /@me on phones (§4.1 step 4): "Voltar ao app", the title, the line and one row
// per category.
export function CategoryList() {
	const t = useTranslations("profile.nav");
	const back = useBackToApp();

	const rows = [
		{
			href: "/@me/account",
			Icon: UserIcon,
			title: t("account"),
			hint: t("accountHint"),
		},
		{
			href: "/@me/preferences",
			Icon: SlidersHorizontalIcon,
			title: t("preferences"),
			hint: t("preferencesHint"),
		},
	] as const;

	return (
		<section className="flex flex-col gap-6">
			<Link href={back} className="nav-item w-fit pr-3">
				<ChevronLeftIcon aria-hidden="true" className="size-5 shrink-0" />
				{t("back")}
			</Link>
			<PageHeader
				id="profile-nav-title"
				title={t("title")}
				subtitle={t("subtitle")}
			/>
			<ul className="flex flex-col gap-4">
				{rows.map(({ href, Icon, title, hint }) => (
					<li key={href}>
						<Link
							href={href}
							className="flex items-center gap-4 rounded-md p-3 hover:bg-surface-hovered active:bg-surface-pressed focus-visible:outline-2 focus-visible:outline-border-focused"
						>
							<Icon aria-hidden="true" className="size-6 shrink-0 text-icon" />
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="font-body-lg font-bold text-text-bold">
									{title}
								</span>
								<span className="font-body-md text-text-secondary">{hint}</span>
							</span>
							<ChevronRightIcon
								aria-hidden="true"
								className="size-6 shrink-0 text-icon"
							/>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}

// The back link of a category page on phones.
export function BackLink({
	href,
	label,
}: Readonly<{ href: string; label: string }>) {
	return (
		<Link href={href} className="nav-item mb-2 w-fit pr-3">
			<ChevronLeftIcon aria-hidden="true" className="size-5 shrink-0" />
			{label}
		</Link>
	);
}
