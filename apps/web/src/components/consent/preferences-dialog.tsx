"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import {
	COOKIE_INVENTORY,
	type ConsentCategory,
	type ConsentChoices,
	OPTIONAL_CATEGORIES,
} from "@/lib/consent";
import { Button } from "../ui/actions/button";
import { Dialog } from "../ui/overlays/dialog";
import { useConsent } from "./consent-provider";

function CookieTable({ category }: Readonly<{ category: ConsentCategory }>) {
	const t = useTranslations("consent");
	const cookies = COOKIE_INVENTORY[category];

	if (cookies.length === 0) {
		return (
			<p className="font-body-xs text-text-secondary">
				{t("dialog.cookie-table.none")}
			</p>
		);
	}

	return (
		<div className="overflow-x-auto">
			<table className="w-full border-collapse text-left font-body-xs">
				<thead>
					<tr className="text-text-secondary">
						<th scope="col" className="py-1 pr-3 font-medium">
							{t("dialog.cookie-table.name")}
						</th>
						<th scope="col" className="py-1 pr-3 font-medium">
							{t("dialog.cookie-table.purpose")}
						</th>
						<th scope="col" className="py-1 font-medium">
							{t("dialog.cookie-table.duration")}
						</th>
					</tr>
				</thead>
				<tbody className="text-text-primary">
					{cookies.map((cookie) => (
						<tr key={cookie.name} className="border-t border-border-input">
							<td className="py-1 pr-3 font-mono">{cookie.name}</td>
							<td className="py-1 pr-3">
								{t(`cookies.${cookie.key}.purpose`)}
							</td>
							<td className="py-1 whitespace-nowrap">
								{t(`cookies.${cookie.key}.duration`)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

function CategorySection({
	category,
	checked,
	locked = false,
	onToggle,
}: Readonly<{
	category: ConsentCategory;
	checked: boolean;
	locked?: boolean;
	onToggle?: (next: boolean) => void;
}>) {
	const t = useTranslations("consent");

	return (
		<section className="flex flex-col gap-2 border-t border-border-input pt-4">
			<div className="flex items-start justify-between gap-4">
				<div className="flex flex-col gap-1">
					<h3 className="font-heading-2xs text-text-primary">
						{t(`categories.${category}.name`)}
					</h3>
					<p className="font-body-sm text-text-secondary">
						{t(`categories.${category}.description`)}
					</p>
				</div>

				{locked ? (
					<span className="shrink-0 rounded-sm bg-background-accent-gray-subtler px-2 py-1 font-body-xs text-text-secondary">
						{t("dialog.always-on")}
					</span>
				) : (
					<label className="flex shrink-0 cursor-pointer items-center gap-2">
						<span className="sr-only">{t(`categories.${category}.name`)}</span>
						<input
							type="checkbox"
							checked={checked}
							onChange={(event) => onToggle?.(event.target.checked)}
							className="peer sr-only"
						/>
						<span
							aria-hidden
							className="relative h-6 w-11 rounded-full bg-background-accent-gray-bold transition-colors peer-checked:bg-background-brand-bold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-border-focused after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-surface after:transition-transform peer-checked:after:translate-x-5"
						/>
					</label>
				)}
			</div>

			<CookieTable category={category} />
		</section>
	);
}

export function PreferencesDialog() {
	const t = useTranslations("consent");
	const tCommon = useTranslations("common");
	const { grants, preferencesOpen, closePreferences, save } = useConsent();

	// every opening starts from the saved choices
	const [draft, setDraft] = useState<ConsentChoices>(grants);
	const [wasOpen, setWasOpen] = useState(preferencesOpen);
	if (wasOpen !== preferencesOpen) {
		setWasOpen(preferencesOpen);
		if (preferencesOpen) setDraft(grants);
	}

	const saving = useRef(false);
	async function savePreferences() {
		if (saving.current) return;
		saving.current = true;
		try {
			await save(draft);
		} finally {
			saving.current = false;
		}
	}

	return (
		<Dialog
			open={preferencesOpen}
			onClose={closePreferences}
			width="lg"
			dismissOnBackdrop={false}
			title={t("dialog.title")}
			description={t("dialog.description")}
			closeLabel={tCommon("close")}
			footer={
				<Button
					text={t("dialog.save")}
					variant="primary"
					onPress={() => void savePreferences()}
					className="w-auto px-4"
				/>
			}
		>
			<CategorySection category="necessary" checked locked />

			{OPTIONAL_CATEGORIES.map((category) => (
				<CategorySection
					key={category}
					category={category}
					checked={draft[category]}
					onToggle={(next) =>
						setDraft((current) => ({ ...current, [category]: next }))
					}
				/>
			))}
		</Dialog>
	);
}
