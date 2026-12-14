"use client";

import type { ClientSummary } from "@planici/schemas";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { listClients } from "@/lib/api/clients";
import { EntityPicker, type PickerCopy } from "./entity-picker";
import { type PickerPage, usePickerList } from "./use-picker-list";

async function fetchClients(args: {
	q?: string;
	after?: string;
}): Promise<PickerPage<ClientSummary>> {
	const result = await listClients({ ...args, status: "active" });
	if (!result.ok) return result;
	return {
		ok: true,
		items: result.list.clients,
		nextCursor: result.list.nextCursor,
	};
}

const useClients = (q: string | undefined, enabled: boolean) =>
	usePickerList("clients", fetchClients, q, enabled);

// Cliente: the tenant's active clients by name, the e-mail below each (4.2 step 2).
export function ClientPicker({
	value,
	onChange,
	error,
}: Readonly<{
	value: ClientSummary | null;
	onChange: (value: ClientSummary | null) => void;
	error?: string;
}>) {
	const t = useTranslations("appointments.form");
	const tAgenda = useTranslations("agenda");
	const { tenant } = useParams<{ tenant: string }>();

	const copy: PickerCopy = {
		label: `${t("client")} *`,
		placeholder: t("clientPlaceholder"),
		loading: t("clients.loading"),
		error: t("clients.error"),
		retry: tAgenda("retry"),
		empty: t("clients.empty"),
		create: t("clients.create"),
		createHref: `/orgs/${tenant}/clients`,
		searchHint: t("searchHint"),
		noResults: (q) => t("clients.noResults", { q }),
	};

	return (
		<EntityPicker
			copy={copy}
			value={value}
			onChange={onChange}
			error={error}
			useSource={useClients}
			labelOf={(client) => client.name}
			renderItem={(client) => (
				<>
					<span className="block truncate font-medium">{client.name}</span>
					<span className="block truncate text-text-secondary">
						{client.email}
					</span>
				</>
			)}
		/>
	);
}
