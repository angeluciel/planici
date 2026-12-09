import { renderLegalPage } from "../_components/legal-page";

export default function TermsPage({
	params,
}: Readonly<{ params: Promise<{ lang: string }> }>) {
	return renderLegalPage("terms", params);
}
