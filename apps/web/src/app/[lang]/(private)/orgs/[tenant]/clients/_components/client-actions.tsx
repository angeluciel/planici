"use client";

import { useParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import type { RecordData } from "../../_components/records/record-adapter";
import { RecordViewActions } from "../../_components/records/record-header-actions";
import { useClientActions } from "./use-client-actions";

// The header's actions on a client's details page (SPEC-0004 §4.4, §4.5,
// SPEC-0017 R4), rendered through RecordView's `actions`. `reload` re-reads the
// client. The dialogs and requests are shared with the list (SPEC-0018 P-3).
export function ClientActions({
	record,
	editHref,
	reload,
}: Readonly<{ record: RecordData; editHref: string; reload: () => void }>) {
	const router = useRouter();
	const { tenant } = useParams<{ tenant: string }>();
	const actions = useClientActions((event) => {
		if (event === "deleted") router.replace(`/orgs/${tenant}/clients`);
		else reload();
	});

	const target = {
		id: record.id,
		name: String(record.name ?? ""),
		status: record.status === "inactive" ? "inactive" : "active",
		hasHistory: record.hasHistory === true,
	} as const;
	const busy = actions.busy;

	return (
		<>
			<RecordViewActions
				entity="clients"
				inactive={target.status === "inactive"}
				hasHistory={target.hasHistory}
				busy={
					busy === null
						? undefined
						: busy.action === "delete"
							? "delete"
							: "status"
				}
				editHref={editHref}
				onInactivate={() => actions.requestInactivate(target)}
				onReactivate={() => void actions.reactivate(target)}
				onDelete={() => actions.requestDelete(target)}
			/>
			{actions.dialog}
		</>
	);
}
