import { Suspense } from "react";
import { AgendaPage } from "./_components/agenda-page";

// The agenda reads its view, date and open appointment from the address
// (SPEC-0014 4.1, 4.3), which needs a Suspense boundary.
export default function Page() {
	return (
		<Suspense>
			<AgendaPage />
		</Suspense>
	);
}
