"use client";

import { useLayout } from "../../_components/list/use-layout";
import { ServicesNarrowList } from "./services-narrow-list";
import { ServicesWideList } from "./services-wide-list";

// /services (SPEC-0005 §4.1, R11): a table and a details card on wide screens
// (SPEC-0016), chips and swipe rows on narrow ones (SPEC-0005 R14, R15). No
// layout is known until the client has mounted.
export function ServicesList() {
	const layout = useLayout();
	if (layout === "narrow") return <ServicesNarrowList />;
	return <ServicesWideList layout={layout} />;
}
