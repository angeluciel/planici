// biome-ignore-all lint/a11y/noRedundantRoles: the table's roles must survive a change of CSS display
// biome-ignore-all lint/a11y/useSemanticElements: same reason
"use client";

import { ChevronRightIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { COOKIE_INVENTORY, type ConsentCategory } from "@/lib/consent";
import { cn } from "@/lib/utils";
import { durations } from "@/utils/motion";
import { Switch } from "../ui/inputs/switch";

// One table for both widths. Below 640 px each row becomes a small grid: name
// and duration on one line, the purpose under them. Changing `display` drops a
// table's semantics in some browsers, hence the explicit roles.
function CookieTable({ category }: Readonly<{ category: ConsentCategory }>) {
	const t = useTranslations("consent");
	const cookies = COOKIE_INVENTORY[category];

	if (cookies.length === 0) {
		return (
			<p className="font-body-xs text-text-secondary">
				{t("dialog.cookie-table.none")}
			</p>
		);
	}

	const head = "py-1 pr-3 font-medium last:pr-0";
	return (
		<table
			role="table"
			className="w-full border-collapse text-left font-body-xs max-sm:block"
		>
			<thead role="rowgroup" className="text-text-secondary max-sm:sr-only">
				<tr role="row">
					<th role="columnheader" scope="col" className={head}>
						{t("dialog.cookie-table.name")}
					</th>
					<th role="columnheader" scope="col" className={head}>
						{t("dialog.cookie-table.purpose")}
					</th>
					<th role="columnheader" scope="col" className={head}>
						{t("dialog.cookie-table.duration")}
					</th>
				</tr>
			</thead>
			<tbody role="rowgroup" className="text-text-primary max-sm:block">
				{cookies.map((cookie) => (
					<tr
						key={cookie.name}
						role="row"
						className="border-t border-border-input align-top max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:gap-x-3 max-sm:gap-y-1 max-sm:py-2"
					>
						<td role="cell" className="font-mono sm:py-1 sm:pr-3">
							{cookie.name}
						</td>
						<td
							role="cell"
							className="max-sm:order-last max-sm:col-span-2 sm:py-1 sm:pr-3"
						>
							{t(`cookies.${cookie.key}.purpose`)}
						</td>
						<td role="cell" className="max-sm:text-right sm:py-1">
							{t(`cookies.${cookie.key}.duration`)}
						</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

type CookieCategoryProps = {
	category: ConsentCategory;
	checked: boolean;
	// absent: always on, the switch cannot be changed
	onToggle?: (next: boolean) => void;
};

export function CookieCategory({
	category,
	checked,
	onToggle,
}: Readonly<CookieCategoryProps>) {
	const t = useTranslations("consent");
	const [open, setOpen] = useState(false);
	const reducedMotion = useReducedMotion();
	const contentId = useId();
	const name = t(`categories.${category}.name`);
	const closed = { height: 0, opacity: 0 };

	return (
		<div className="rounded-sm bg-surface-sunken p-2">
			<div className="flex items-center gap-2">
				<h4 className="min-w-0 flex-1">
					<button
						type="button"
						aria-expanded={open}
						aria-controls={contentId}
						onClick={() => setOpen((current) => !current)}
						className="flex w-full cursor-pointer items-center gap-3 rounded-sm text-left font-body-sm font-bold text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focused"
					>
						<ChevronRightIcon
							aria-hidden
							className={cn(
								"size-5 shrink-0 text-icon transition-transform duration-200 ease-out motion-reduce:transition-none",
								open && "rotate-90",
							)}
						/>
						{name}
					</button>
				</h4>
				{!onToggle && (
					<span className="shrink-0 font-body-sm text-text-secondary">
						{t("dialog.always-on")}
					</span>
				)}
				<Switch
					aria-label={name}
					checked={checked}
					onCheckedChange={onToggle}
					readOnly={!onToggle}
					aria-disabled={!onToggle || undefined}
				/>
			</div>

			<div id={contentId}>
				<AnimatePresence initial={false}>
					{open && (
						<motion.div
							key="content"
							initial={reducedMotion ? false : closed}
							animate={{ height: "auto", opacity: 1 }}
							exit={closed}
							transition={{
								duration: reducedMotion ? 0 : durations.normal,
								ease: "easeOut",
							}}
							className="overflow-hidden"
						>
							<div className="flex flex-col gap-2 pt-2 sm:pl-8">
								<p className="font-body-xs text-text-primary">
									{t(`categories.${category}.description`)}
								</p>
								<CookieTable category={category} />
							</div>
						</motion.div>
					)}
				</AnimatePresence>
			</div>
		</div>
	);
}
