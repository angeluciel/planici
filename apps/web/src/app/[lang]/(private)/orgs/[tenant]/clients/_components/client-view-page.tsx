"use client";

import { RecordView } from "../../_components/records/record-view";
import { ClientActions } from "./client-actions";
import { useClientAdapter } from "./client-adapter";

// /clients/[clientId]: the shared details page with the client's actions.
export function ClientViewPage({ clientId }: Readonly<{ clientId: string }>) {
	const adapter = useClientAdapter();

	return (
		<RecordView
			adapter={adapter}
			recordId={clientId}
			actions={(record, reload) => (
				<ClientActions
					record={record}
					editHref={adapter.editHref(record.id)}
					reload={reload}
				/>
			)}
		/>
	);
}
