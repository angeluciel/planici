import { notFound } from "next/navigation";

// SPEC-0015 R2: an address under a supported language that matches no page shows the
// localized [lang]/not-found.tsx screen with 404, instead of the framework's English page.
// Every existing route is more specific, so none is shadowed (R5).
export default function UnknownAddress() {
	notFound();
}
