"use client";

import { PlusIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown";
import { useRouter } from "@/i18n/navigation";
import { useTemplates } from "./use-templates";

const SECTION = { client: "clients", service: "services" } as const;

// [Novo] (SPEC-0004 §4.2, SPEC-0005 §4.2): "Criar novo modelo", a divider,
// then every active template of `kind` in the order the API returns them.
// `floating` is the narrow screens' round button (SPEC-0006 §4.6). `label`
// replaces "Novo" and comes with a plus icon (SPEC-0018 R6).
export function NewRecordMenu({
	kind,
	appearance,
	label,
}: Readonly<{
	kind: "client" | "service";
	appearance: "button" | "floating";
	label?: string;
}>) {
	const section = SECTION[kind];
	const t = useTranslations(section);
	const router = useRouter();
	const { tenant } = useParams<{ tenant: string }>();
	const query = useTemplates(kind);
	const templates = query.data?.filter((form) => form.status === "active");
	const floating = appearance === "floating";

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				variant={appearance === "floating" ? "floating" : "primary"}
				iconOnly={floating}
				icon={
					floating || label ? (
						<PlusIcon
							aria-hidden="true"
							className={floating ? "size-6" : "size-4"}
						/>
					) : undefined
				}
				label={label ?? (floating ? t("new.floating") : t("new.button"))}
			/>
			<DropdownMenuContent side={floating ? "top" : "bottom"} align="end">
				<DropdownMenuItem
					onClick={() =>
						router.push(`/orgs/${tenant}/forms/new?from=${section}`)
					}
				>
					{t("new.createTemplate")}
				</DropdownMenuItem>
				{templates?.length === 0 && (
					<p className="px-1.5 py-1 font-body-sm text-text-secondary">
						{t("new.noTemplates")}
					</p>
				)}
				{templates && templates.length > 0 && (
					<>
						<DropdownMenuSeparator />
						{templates.map((form) => (
							<DropdownMenuItem
								key={form.id}
								onClick={() =>
									router.push(`/orgs/${tenant}/${section}/new?form=${form.id}`)
								}
							>
								{form.name}
							</DropdownMenuItem>
						))}
					</>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
