"use client";

import { useTranslations } from "next-intl";
import { maskPhone } from "../records/masks";

// The phone, masked, or "—" announced as "Sem telefone" (R1, R10).
export function PhoneText({ phone }: Readonly<{ phone: string | null }>) {
	const t = useTranslations("clients.list");
	if (phone) return <>{maskPhone(phone)}</>;
	return (
		<>
			<span aria-hidden="true">—</span>
			<span className="sr-only">{t("noPhone")}</span>
		</>
	);
}
