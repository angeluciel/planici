"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { PlusIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Menu, MenuItem } from "@/components/ui/menu";
import { useRouter } from "@/i18n/navigation";
import { useServiceTemplates } from "./use-service-templates";

// [Novo] (SPEC-0005 §4.2): "Criar novo modelo", a divider, then every active
// service template in the order the API returns them. `floating` is the narrow
// screens' round button. `label` replaces "Novo" and comes with a plus icon.
export function NewServiceMenu({
	appearance,
	label,
}: Readonly<{ appearance: "button" | "floating"; label?: string }>) {
	const t = useTranslations("services");
	const router = useRouter();
	const { tenant } = useParams<{ tenant: string }>();
	const query = useServiceTemplates();
	const templates = query.data?.filter((form) => form.status === "active");
	const floating = appearance === "floating";

	return (
		<Menu
			label={label ?? (floating ? t("new.floating") : t("new.button"))}
			appearance={appearance}
			trigger={
				floating || label ? (
					<PlusIcon
						aria-hidden="true"
						className={floating ? "size-6" : "size-4"}
					/>
				) : undefined
			}
		>
			<MenuItem
				onSelect={() => router.push(`/orgs/${tenant}/forms/new?from=services`)}
			>
				{t("new.createTemplate")}
			</MenuItem>
			{templates?.length === 0 && (
				<p className="px-3 py-2 font-body-sm text-text-secondary">
					{t("new.noTemplates")}
				</p>
			)}
			{templates && templates.length > 0 && (
				<>
					<BaseMenu.Separator className="my-1 w-full border-t border-border" />
					{templates.map((form) => (
						<MenuItem
							key={form.id}
							onSelect={() =>
								router.push(`/orgs/${tenant}/services/new?form=${form.id}`)
							}
						>
							{form.name}
						</MenuItem>
					))}
				</>
			)}
		</Menu>
	);
}
