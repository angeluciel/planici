"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown";
import type { ServiceTarget, useServiceActions } from "./use-service-actions";

// "Mais ações" of a service, in its row and in its details card (SPEC-0016 R7).
export function ServiceRowMenu({
	service,
	actions,
}: Readonly<{
	service: ServiceTarget;
	actions: Pick<
		ReturnType<typeof useServiceActions>,
		"archive" | "reactivate" | "requestDelete"
	>;
}>) {
	const t = useTranslations("services.actions");

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				variant="ghost"
				iconOnly
				icon={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
				label={t("menu")}
			/>
			<DropdownMenuContent align="end">
				{service.status === "inactive" ? (
					<DropdownMenuItem onClick={() => void actions.reactivate(service)}>
						{t("reactivate")}
					</DropdownMenuItem>
				) : (
					<DropdownMenuItem onClick={() => void actions.archive(service)}>
						{t("archive")}
					</DropdownMenuItem>
				)}
				<DropdownMenuItem onClick={() => actions.requestDelete(service)}>
					{t("delete")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
