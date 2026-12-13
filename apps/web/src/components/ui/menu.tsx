"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { buttonVariants } from "./button";

type Appearance = "icon" | "row" | "button" | "floating";

const TRIGGER: Record<Appearance, string> = {
	icon: "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-icon hover:bg-surface-hovered focus-visible:outline-2 focus-visible:outline-border-focused data-popup-open:bg-surface-pressed",
	row: "flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-1 font-body-sm text-text-primary hover:bg-surface-overlay-hovered focus-visible:outline-2 focus-visible:outline-border-focused data-popup-open:bg-surface-overlay-hovered",
	floating:
		"fixed right-4 bottom-4 z-40 flex size-11 cursor-pointer items-center justify-center rounded-full bg-background-brand-bold text-icon-inverse shadow-overlay [&_svg]:size-7 hover:bg-background-brand-bold-hovered focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focused data-popup-open:bg-background-brand-bold-pressed",
	button: buttonVariants({ variant: "primary" }).root({
		class:
			"w-auto link-button link-button-primary data-popup-open:bg-background-brand-bold-pressed",
	}),
};

const SIDE = {
	icon: "bottom",
	row: "right",
	button: "bottom",
	floating: "top",
} as const;

function TriggerContent({
	appearance,
	label,
	trigger,
}: Readonly<{ appearance: Appearance; label: string; trigger?: ReactNode }>) {
	if (appearance === "row")
		return (
			<>
				<span>{label}</span>
				<ChevronRightIcon
					aria-hidden="true"
					className="ml-auto size-4 text-icon-subtle"
				/>
			</>
		);
	if (appearance === "button")
		return (
			<>
				{trigger}
				<span>{label}</span>
				<ChevronDownIcon aria-hidden="true" className="size-4" />
			</>
		);
	return trigger;
}

// Action menu: the trigger is a button with the caller's accessible name; the
// popup is role="menu" and arrow keys move between its items.
// `icon` look: `trigger` is the icon. `row` look: a full-width list row that
// shows `label` and a chevron (settings panels); `trigger` is ignored.
// `floating` look: a round primary button fixed at the bottom right that shows
// only `trigger`; its popup opens upward.
// `button` look: a primary button that shows `trigger` (a leading icon),
// `label` and a down chevron.
export function Menu({
	label,
	trigger,
	appearance = "icon",
	open,
	onOpenChange,
	children,
}: Readonly<{
	label: string;
	trigger?: ReactNode;
	appearance?: Appearance;
	// optional control of the popup (a long press opens a row's menu)
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	children: ReactNode;
}>) {
	return (
		<BaseMenu.Root
			open={open}
			onOpenChange={onOpenChange ? (next) => onOpenChange(next) : undefined}
		>
			<BaseMenu.Trigger
				aria-label={
					appearance === "icon" || appearance === "floating" ? label : undefined
				}
				className={TRIGGER[appearance]}
				onKeyDown={(event) => {
					// Enter opens on keydown, as a native button does, without relying
					// on the browser to turn the key into a click
					if (event.key !== "Enter" || event.repeat) return;
					event.preventDefault();
					event.currentTarget.click();
				}}
			>
				<TriggerContent
					appearance={appearance}
					label={label}
					trigger={trigger}
				/>
			</BaseMenu.Trigger>
			<BaseMenu.Portal>
				<BaseMenu.Positioner
					side={SIDE[appearance]}
					align={appearance === "row" ? "start" : "end"}
					sideOffset={4}
					className="z-50"
				>
					<BaseMenu.Popup className="flex min-w-44 flex-col rounded-md bg-surface-overlay py-1 text-text-primary shadow-overlay focus:outline-none">
						{children}
					</BaseMenu.Popup>
				</BaseMenu.Positioner>
			</BaseMenu.Portal>
		</BaseMenu.Root>
	);
}

export function MenuItem({
	onSelect,
	disabled,
	description,
	children,
}: Readonly<{
	onSelect: () => void;
	disabled?: boolean;
	// a second, quieter line, such as why the item is disabled
	description?: string;
	children: ReactNode;
}>) {
	const id = useId();
	return (
		<BaseMenu.Item
			disabled={disabled}
			onClick={onSelect}
			aria-labelledby={description ? `${id}-label` : undefined}
			aria-describedby={description ? `${id}-description` : undefined}
			className="flex cursor-pointer items-center gap-2 px-3 py-2 font-body-sm text-text-primary outline-none data-disabled:cursor-not-allowed data-disabled:text-text-disabled data-highlighted:bg-surface-hovered"
		>
			{description ? (
				<span className="flex max-w-56 flex-col">
					<span id={`${id}-label`}>{children}</span>
					<span
						id={`${id}-description`}
						className="font-body-caption text-text-secondary"
					>
						{description}
					</span>
				</span>
			) : (
				children
			)}
		</BaseMenu.Item>
	);
}
