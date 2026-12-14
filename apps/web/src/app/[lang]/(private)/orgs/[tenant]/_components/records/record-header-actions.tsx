"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/actions/button";
import { ButtonLink } from "@/components/ui/actions/button-link";
import { SpinnerIcon } from "@/components/ui/feedback/spinner-icon";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown";
import { useLayout } from "../list/use-layout";

type Entity = "clients" | "services";

// [Cancelar] and [Salvar] of the new and edit pages (SPEC-0017 R4). Narrow
// screens have only [Salvar]: the way back cancels. [Salvar] submits the form
// the header is in.
export function RecordFormActions({
	entity,
	saving = false,
	onCancel,
}: Readonly<{ entity: Entity; saving?: boolean; onCancel: () => void }>) {
	const t = useTranslations(`${entity}.form`);
	return (
		<>
			<Button
				variant="secondary"
				text={t("cancel")}
				className="w-auto max-md:hidden"
				disabled={saving}
				onPress={onCancel}
			/>
			<Button
				type="submit"
				variant="primary"
				text={saving ? t("saving") : t("save")}
				className="w-auto"
				leadingIcon={saving ? SpinnerIcon : undefined}
				disabled={saving}
				aria-busy={saving}
			/>
		</>
	);
}

// each entity already has its own words for the same status change
const STATUS_KEYS = {
	clients: { inactivate: "inactivate.action", reactivate: "reactivate.action" },
	services: { inactivate: "actions.archive", reactivate: "actions.reactivate" },
} as const;

// The actions of the details page (SPEC-0017 R4). The status change is a
// button on wide screens and a menu item on narrow ones.
export function RecordViewActions({
	entity,
	inactive,
	hasHistory,
	busy,
	editHref,
	onInactivate,
	onReactivate,
	onDelete,
}: Readonly<{
	entity: Entity;
	inactive: boolean;
	// a record with history cannot be deleted
	hasHistory: boolean;
	// what is running, if anything
	busy?: "status" | "delete";
	editHref: string;
	onInactivate: () => void;
	onReactivate: () => void;
	onDelete: () => void;
}>) {
	const t = useTranslations(entity);
	const narrow = useLayout() === "narrow";

	const statusChange = inactive ? "reactivate" : "inactivate";
	const statusLabel = t(STATUS_KEYS[entity][statusChange]);
	const onStatusChange = inactive ? onReactivate : onInactivate;

	return (
		<>
			{!narrow && (
				<Button
					variant="secondary"
					text={
						busy === "status" ? t(`${statusChange}.inProgress`) : statusLabel
					}
					className="w-auto"
					leadingIcon={busy === "status" ? SpinnerIcon : undefined}
					disabled={busy !== undefined}
					aria-busy={busy === "status"}
					onPress={onStatusChange}
				/>
			)}
			<ButtonLink href={editHref} variant="primary" text={t("form.edit")} />
			{/* on narrow screens the icon itself lines up with the page's edge */}
			<div className="max-md:-mr-2.5">
				<DropdownMenu>
					<DropdownMenuTrigger
						variant="ghost"
						iconOnly
						icon={
							<EllipsisVerticalIcon aria-hidden="true" className="size-4" />
						}
						label={t("actions.menu")}
					/>
					<DropdownMenuContent align="end">
						{narrow && (
							<DropdownMenuItem
								disabled={busy !== undefined}
								onClick={onStatusChange}
							>
								{statusLabel}
							</DropdownMenuItem>
						)}
						<DropdownMenuItem
							disabled={busy !== undefined || hasHistory}
							description={hasHistory ? t("delete.hasHistory") : undefined}
							onClick={onDelete}
						>
							{t("delete.action")}
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
		</>
	);
}
