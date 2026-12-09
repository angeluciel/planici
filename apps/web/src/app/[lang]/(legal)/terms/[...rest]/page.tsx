import { notFound } from "next/navigation";

// SPEC-0013 R4, AC-0013-08: earlier versions and other addresses below the document have no page.
export default function UnknownLegalAddress() {
	notFound();
}
