"use client";

import { RecordView } from "../../_components/records/record-view";
import { ServiceActions } from "./service-actions";
import { useServiceAdapter } from "./service-adapter";

// /services/[serviceId]: the shared details page with the service's actions.
export function ServiceViewPage({
	serviceId,
}: Readonly<{ serviceId: string }>) {
	const adapter = useServiceAdapter();

	return (
		<RecordView
			adapter={adapter}
			recordId={serviceId}
			actions={(record, reload) => (
				<ServiceActions
					record={record}
					editHref={adapter.editHref(record.id)}
					reload={reload}
				/>
			)}
		/>
	);
}
