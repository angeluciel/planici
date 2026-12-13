"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Menu, MenuItem } from "@/components/ui/menu";
import type { ClientTarget, useClientActions } from "./use-client-actions";

// "Mais ações" of a client, in its row and in its details card (SPEC-0018 R7).
// "Excluir" of a client with history is disabled, with the reason below it.
export function ClientRowMenu({
	client,
	actions,
}: Readonly<{
	client: ClientTarget;
	actions: Pick<
		ReturnType<typeof useClientActions>,
		"requestInactivate" | "reactivate" | "requestDelete"
	>;
}>) {
	const t = useTranslations("clients");

	return (
		<Menu
			label={t("actions.menu")}
			trigger={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
		>
			{client.status === "inactive" ? (
				<MenuItem onSelect={() => void actions.reactivate(client)}>
					{t("actions.reactivate")}
				</MenuItem>
			) : (
				<MenuItem onSelect={() => actions.requestInactivate(client)}>
					{t("actions.inactivate")}
				</MenuItem>
			)}
			<MenuItem
				disabled={client.hasHistory}
				description={client.hasHistory ? t("delete.hasHistory") : undefined}
				onSelect={() => actions.requestDelete(client)}
			>
				{t("actions.delete")}
			</MenuItem>
		</Menu>
	);
}
