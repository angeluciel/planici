"use client";

import { useTranslations } from "next-intl";
import { Tag, tagVariants } from "@/components/ui/display/tag";
import { Link } from "@/i18n/navigation";

// The tags beside a record's name (SPEC-0017 R2): its template, the version it
// was filled in with, and whether it is archived or inactive.
export function RecordTags({
	entity,
	template,
	templateHref,
	version,
	inactive = false,
}: Readonly<{
	entity: string;
	template: string;
	// the template's editor; with it the tag is a link
	templateHref?: string;
	version?: number;
	inactive?: boolean;
}>) {
	const t = useTranslations(entity);
	return (
		<>
			{templateHref ? (
				<Link
					href={templateHref}
					className={tagVariants({ interactive: true })}
				>
					<span className="truncate">{template}</span>
				</Link>
			) : (
				<Tag>{template}</Tag>
			)}
			{version !== undefined && <Tag>{t("view.versionTag", { version })}</Tag>}
			{inactive && <Tag>{t("list.inactiveBadge")}</Tag>}
		</>
	);
}
