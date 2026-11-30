import { renderLegalPage } from "../_components/legal-page";

export default function PrivacyPage({
	params,
}: Readonly<{ params: Promise<{ lang: string }> }>) {
	return renderLegalPage("privacy", params);
}
