"use client";

import type { ServiceSummary } from "@planici/schemas";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { listServices } from "@/lib/api/services";
import { formatDuration } from "@/lib/services/duration";
import { formatPrice } from "@/lib/services/price";
import { EntityPicker, type PickerCopy } from "./entity-picker";
import { type PickerPage, usePickerList } from "./use-picker-list";

async function fetchServices(args: {
	q?: string;
	after?: string;
}): Promise<PickerPage<ServiceSummary>> {
	const result = await listServices({ ...args, status: "active" });
	if (!result.ok) return result;
	return {
		ok: true,
		items: result.list.services,
		nextCursor: result.list.nextCursor,
	};
}

const useServices = (q: string | undefined, enabled: boolean) =>
	usePickerList("services", fetchServices, q, enabled);

// Serviço: the tenant's active services by name, with duration and price (4.2 step 3).
export function ServicePicker({
	value,
	onChange,
	error,
}: Readonly<{
	value: ServiceSummary | null;
	onChange: (value: ServiceSummary | null) => void;
	error?: string;
}>) {
	const t = useTranslations("appointments.form");
	const tAgenda = useTranslations("agenda");
	const { tenant } = useParams<{ tenant: string }>();

	const copy: PickerCopy = {
		label: `${t("service")} *`,
		placeholder: t("servicePlaceholder"),
		loading: t("services.loading"),
		error: t("services.error"),
		retry: tAgenda("retry"),
		empty: t("services.empty"),
		create: t("services.create"),
		createHref: `/orgs/${tenant}/services`,
		searchHint: t("searchHint"),
		noResults: (q) => t("services.noResults", { q }),
	};

	return (
		<EntityPicker
			copy={copy}
			value={value}
			onChange={onChange}
			error={error}
			useSource={useServices}
			labelOf={(service) => service.name}
			renderItem={(service) => (
				<>
					<span className="block truncate font-medium">{service.name}</span>
					<span className="block truncate text-text-secondary">
						{formatDuration(service.durationMinutes)} ·{" "}
						{formatPrice(service.priceCents)}
					</span>
				</>
			)}
		/>
	);
}
