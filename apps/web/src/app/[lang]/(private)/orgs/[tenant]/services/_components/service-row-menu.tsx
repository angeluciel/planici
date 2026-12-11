"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Menu, MenuItem } from "@/components/ui/menu";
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
		<Menu
			label={t("menu")}
			trigger={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
		>
			{service.status === "inactive" ? (
				<MenuItem onSelect={() => void actions.reactivate(service)}>
					{t("reactivate")}
				</MenuItem>
			) : (
				<MenuItem onSelect={() => void actions.archive(service)}>
					{t("archive")}
				</MenuItem>
			)}
			<MenuItem onSelect={() => actions.requestDelete(service)}>
				{t("delete")}
			</MenuItem>
		</Menu>
	);
}
