"use client";

import { PanelLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode, RefObject } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown";
import { cn } from "@/lib/utils";
import type { SidebarMode } from "./use-sidebar-mode";

const MODES = ["expanded", "collapsed", "hover"] as const;

type OpenChange = NonNullable<
	ComponentProps<typeof DropdownMenu>["onOpenChange"]
>;

// Whether the menu was closed from the keyboard. Base UI gives `finalFocus` no
// close type for a press on an option, so it is read from the event: a press
// made with a key has `detail` 0.
export function closedByKeyboard({
	reason,
	event,
}: Parameters<OpenChange>[1]): boolean {
	if (reason === "escape-key") return true;
	return (
		(reason === "item-press" || reason === "trigger-press") &&
		"detail" in event &&
		event.detail === 0
	);
}

// The menu that chooses how the sidebar behaves (SPEC-0021). The row goes inside
// the sidebar and the options beside it: React events bubble through portals, so
// options inside the sidebar would count as its own hover and focus.
export function SidebarModeMenu({
	open,
	onOpenChange,
	children,
}: Readonly<{
	open: boolean;
	onOpenChange: OpenChange;
	children: ReactNode;
}>) {
	return (
		<DropdownMenu open={open} onOpenChange={onOpenChange}>
			{children}
		</DropdownMenu>
	);
}

export function SidebarModeTrigger({
	ref,
	expanded,
}: Readonly<{
	ref: RefObject<HTMLButtonElement | null>;
	expanded: boolean;
}>) {
	const t = useTranslations("shell.sidebar");
	return (
		<DropdownMenuTrigger
			ref={ref}
			aria-label={t("title")}
			title={t("title")}
			className="flex size-8 w-full cursor-pointer items-center gap-3 rounded-md px-1.5 text-icon-subtle hover:bg-surface-hovered focus-visible:outline-2 focus-visible:outline-border-focused data-popup-open:bg-surface-pressed"
		>
			<PanelLeftIcon
				aria-hidden="true"
				className="size-5 shrink-0 stroke-[1.5]"
			/>
			<span
				className={cn("whitespace-nowrap font-body-sm", !expanded && "sr-only")}
			>
				{t("label")}
			</span>
		</DropdownMenuTrigger>
	);
}

export function SidebarModeOptions({
	mode,
	onModeChange,
	finalFocus,
}: Readonly<{
	mode: SidebarMode;
	onModeChange: (mode: SidebarMode) => void;
	finalFocus: ComponentProps<typeof DropdownMenuContent>["finalFocus"];
}>) {
	const t = useTranslations("shell.sidebar");
	return (
		<DropdownMenuContent
			side="right"
			align="end"
			sideOffset={12}
			finalFocus={finalFocus}
			className="w-64"
		>
			<DropdownMenuGroup>
				<DropdownMenuLabel>{t("title")}</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuRadioGroup
					value={mode}
					onValueChange={(next) => {
						const chosen = MODES.find((value) => value === next);
						if (chosen) onModeChange(chosen);
					}}
				>
					{MODES.map((value) => (
						<DropdownMenuRadioItem
							key={value}
							value={value}
							closeOnClick
							className="min-h-9"
						>
							{t(`modes.${value}`)}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuGroup>
		</DropdownMenuContent>
	);
}
