"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { CATEGORY_ORDER, type ConsentChoices } from "@/lib/consent";
import { Button } from "../ui/actions/button";
import { Alert } from "../ui/feedback/alert";
import { Dialog } from "../ui/overlays/dialog";
import { useConsent } from "./consent-provider";
import { CookieCategory } from "./cookie-category";

// "Aceitar todos" is far above the error when cards are open
function reveal(element: HTMLElement | null) {
	element?.scrollIntoView?.({ block: "nearest" });
}

export function PreferencesDialog() {
	const t = useTranslations("consent");
	const tCommon = useTranslations("common");
	const { grants, preferencesOpen, closePreferences, acceptAll, save } =
		useConsent();

	// every opening starts from the saved choices
	const [draft, setDraft] = useState<ConsentChoices>(grants);
	const [failed, setFailed] = useState(false);
	const [wasOpen, setWasOpen] = useState(preferencesOpen);
	if (wasOpen !== preferencesOpen) {
		setWasOpen(preferencesOpen);
		if (preferencesOpen) {
			setDraft(grants);
			setFailed(false);
		}
	}

	const saving = useRef(false);
	async function attempt(store: () => Promise<void>) {
		if (saving.current) return;
		saving.current = true;
		setFailed(false);
		try {
			await store();
		} catch {
			// the browser refused to store the choice
			setFailed(true);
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
			closeLabel={tCommon("close")}
			footer={
				<Button
					text={t("dialog.save")}
					variant="primary"
					onPress={() => void attempt(() => save(draft))}
					className="w-auto px-4"
				/>
			}
		>
			<p className="font-body-lg font-semibold text-text-primary">
				{t("dialog.subtitle")}
			</p>
			<BaseDialog.Description className="font-body-sm text-text-secondary">
				{t.rich("dialog.description", {
					// another tab, so an unsaved choice is kept
					policy: (chunks) => (
						<Link
							href="/privacy"
							target="_blank"
							rel="noopener noreferrer"
							className="link-colors underline"
						>
							{chunks}
							<span className="sr-only"> {tCommon("new-tab")}</span>
						</Link>
					),
				})}
			</BaseDialog.Description>

			<div className="flex items-center justify-between gap-4">
				<h3 className="font-body-lg font-semibold text-text-primary">
					{t("dialog.categories")}
				</h3>
				<Button
					text={t("banner.accept-all")}
					variant="primary"
					onPress={() => void attempt(acceptAll)}
					className="w-auto shrink-0"
				/>
			</div>

			<div className="flex flex-col gap-2">
				{CATEGORY_ORDER.map((category) =>
					category === "necessary" ? (
						<CookieCategory key={category} category={category} checked />
					) : (
						<CookieCategory
							key={category}
							category={category}
							checked={draft[category]}
							onToggle={(next) =>
								setDraft((current) => ({ ...current, [category]: next }))
							}
						/>
					),
				)}
			</div>

			{failed && (
				<div ref={reveal}>
					<Alert>{t("dialog.save-error")}</Alert>
				</div>
			)}
		</Dialog>
	);
}
