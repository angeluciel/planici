"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Dialog } from "@/components/ui/overlays/dialog";
import { Sheet } from "@/components/ui/overlays/sheet";
import { useWideNav } from "@/hooks/use-media-query";

type ProfileDialogProps = {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: ReactNode;
	// false while a request runs: Esc, the close control and the backdrop do nothing
	dismissible?: boolean;
	children: ReactNode;
	// the main button and, beside it, the way out
	primary?: ReactNode;
	secondary?: ReactNode;
};

// The dialogs of the profile (SPEC-0011 §4.1 step 6): a dialog on wide screens,
// a bottom sheet on phones, with the main button above "Cancelar".
export function ProfileDialog({
	open,
	onClose,
	title,
	description,
	dismissible = true,
	children,
	primary,
	secondary,
}: Readonly<ProfileDialogProps>) {
	const t = useTranslations("profile");
	const wide = useWideNav();
	const close = () => {
		if (dismissible) onClose();
	};

	if (!wide) {
		return (
			<Sheet open={open} onClose={close} title={title} closeLabel={t("close")}>
				<div className="flex flex-col gap-4 pt-2">
					{description && (
						<p className="font-body-sm text-text-secondary">{description}</p>
					)}
					{children}
					{(primary || secondary) && (
						<div className="flex flex-col gap-2">
							{primary}
							{secondary}
						</div>
					)}
				</div>
			</Sheet>
		);
	}

	return (
		<Dialog
			open={open}
			onClose={onClose}
			dismissible={dismissible}
			title={title}
			description={description}
			closeLabel={t("close")}
			footer={
				primary || secondary ? (
					<div className="contents [&>button]:w-auto">
						{secondary}
						{primary}
					</div>
				) : undefined
			}
		>
			{children}
		</Dialog>
	);
}
