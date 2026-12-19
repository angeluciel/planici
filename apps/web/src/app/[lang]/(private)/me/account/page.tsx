"use client";

import { useTranslations } from "next-intl";
import { useWideNav } from "@/hooks/use-media-query";
import { PersonalData } from "../_components/personal-data";
import { BackLink } from "../_components/profile-nav";

export default function AccountPage() {
	const t = useTranslations("profile.nav");
	const wide = useWideNav();

	return (
		<PersonalData
			back={wide ? undefined : <BackLink href="/@me" label={t("title")} />}
		/>
	);
}
