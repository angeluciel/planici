import {
	BookOpenIcon,
	Calendar1Icon,
	ChartLineIcon,
	CheckCircle2Icon,
	CoinsIcon,
	Settings2Icon,
	UserRoundPenIcon,
	WalletCardsIcon,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const groups = [
	{
		id: "agenda",
		items: [{ id: "quickAgenda", icon: Calendar1Icon, path: "agenda" }],
	},
	{
		id: "work",
		items: [
			{ id: "clients", icon: UserRoundPenIcon, path: "clients" },
			{ id: "services", icon: CoinsIcon, path: "services" },
			{ id: "packages", icon: BookOpenIcon },
			{ id: "forms", icon: CheckCircle2Icon, path: "forms" },
		],
	},
	{
		id: "accounts",
		items: [
			{ id: "invoices", icon: WalletCardsIcon },
			{ id: "dashboard", icon: ChartLineIcon },
		],
	},
] as const;

export function SidebarContent({
	expanded,
	onNavigate,
}: Readonly<{ expanded: boolean; onNavigate?: () => void }>) {
	const t = useTranslations("shell.nav");
	const { tenant } = useParams<{ tenant: string }>();
	const pathname = usePathname();
	const labelClass = cn("whitespace-nowrap", !expanded && "sr-only");

	return (
		<>
			<nav
				aria-label={t("main")}
				className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
			>
				{groups.map((group, index) => (
					<section
						key={group.id}
						aria-label={t(`groups.${group.id}`)}
						className={cn(
							"flex flex-col gap-1 py-1",
							index > 0 && "border-t border-border",
						)}
					>
						{group.items.map((item) => {
							const Icon = item.icon;
							const label = t(`items.${item.id}`);
							const href =
								"path" in item ? `/orgs/${tenant}/${item.path}` : undefined;
							const active =
								href !== undefined &&
								(pathname === href || pathname.startsWith(`${href}/`));
							const content = (
								<>
									<Icon
										aria-hidden="true"
										className="size-5 shrink-0 stroke-[1.5]"
									/>
									<span className={labelClass}>{label}</span>
								</>
							);
							return href ? (
								<Link
									key={item.id}
									href={href}
									onClick={onNavigate}
									aria-current={active ? "page" : undefined}
									title={!expanded ? label : undefined}
									className={cn(
										"nav-item",
										active && "bg-surface-pressed font-medium text-text-bold",
									)}
								>
									{content}
								</Link>
							) : (
								// These pages do not exist yet; do not send users to invented routes.
								<button
									key={item.id}
									type="button"
									disabled
									title={t("comingSoon", { name: label })}
									className={cn("nav-item", "cursor-not-allowed opacity-50")}
								>
									{content}
								</button>
							);
						})}
					</section>
				))}
			</nav>
			{/* bottom content */}
			<div className="shrink-0 border-t border-border py-1">
				<button
					type="button"
					disabled
					title={t("comingSoon", { name: t("items.settings") })}
					className={cn("nav-item", "cursor-not-allowed opacity-50")}
				>
					<Settings2Icon
						aria-hidden="true"
						className="size-5 stroke-[1.5] shrink-0"
					/>
					<span className={labelClass}>{t("items.settings")}</span>
				</button>
			</div>
		</>
	);
}
