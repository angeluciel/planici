"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown";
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
		<DropdownMenu>
			<DropdownMenuTrigger
				variant="ghost"
				iconOnly
				icon={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
				label={t("actions.menu")}
			/>
			<DropdownMenuContent align="end">
				{client.status === "inactive" ? (
					<DropdownMenuItem onClick={() => void actions.reactivate(client)}>
						{t("actions.reactivate")}
					</DropdownMenuItem>
				) : (
					<DropdownMenuItem onClick={() => actions.requestInactivate(client)}>
						{t("actions.inactivate")}
					</DropdownMenuItem>
				)}
				<DropdownMenuItem
					disabled={client.hasHistory}
					description={client.hasHistory ? t("delete.hasHistory") : undefined}
					onClick={() => actions.requestDelete(client)}
				>
					{t("actions.delete")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
