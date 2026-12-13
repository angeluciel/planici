"use client";

import { useParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import type { RecordData } from "../../_components/records/record-adapter";
import { RecordViewActions } from "../../_components/records/record-header-actions";
import { type ServiceTarget, useServiceActions } from "./use-service-actions";

// The header's actions on a service's details page (SPEC-0005 §4.4, SPEC-0017
// R4), rendered through RecordView's `actions`. `reload` re-reads the service.
export function ServiceActions({
	record,
	editHref,
	reload,
}: Readonly<{ record: RecordData; editHref: string; reload: () => void }>) {
	const router = useRouter();
	const { tenant } = useParams<{ tenant: string }>();

	const target: ServiceTarget = {
		id: record.id,
		name: String(record.name ?? ""),
		status: record.status === "inactive" ? "inactive" : "active",
		hasHistory: record.hasHistory === true,
	};

	const actions = useServiceActions((event) => {
		if (event === "deleted") router.replace(`/orgs/${tenant}/services`);
		else reload();
	});
	const running = actions.busy?.action;

	return (
		<>
			<RecordViewActions
				entity="services"
				inactive={target.status === "inactive"}
				hasHistory={target.hasHistory}
				busy={running && (running === "delete" ? "delete" : "status")}
				editHref={editHref}
				onInactivate={() => void actions.archive(target)}
				onReactivate={() => void actions.reactivate(target)}
				onDelete={() => actions.requestDelete(target)}
			/>
			{actions.dialog}
		</>
	);
}
