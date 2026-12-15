"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import {
	AnimatePresence,
	type HTMLMotionProps,
	motion,
	useReducedMotion,
} from "motion/react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "../actions/button";

// Whether the nearest menu or submenu is open. Its content is rendered only
// while open, inside AnimatePresence, so Motion can play the exit before the
// popup leaves the page and a closed menu is never in the DOM.
const OpenContext = React.createContext(false);

// The open state of a menu, controlled by the caller or kept here.
function useOpenState<Details>(
	open: boolean | undefined,
	defaultOpen: boolean | undefined,
	onOpenChange: ((open: boolean, details: Details) => void) | undefined,
) {
	const [uncontrolled, setUncontrolled] = React.useState(defaultOpen ?? false);
	const current = open ?? uncontrolled;
	const change = (next: boolean, details: Details) => {
		onOpenChange?.(next, details);
		if (open === undefined) setUncontrolled(next);
	};
	return [current, change] as const;
}

function DropdownMenu({
	open,
	defaultOpen,
	onOpenChange,
	...props
}: Readonly<MenuPrimitive.Root.Props>) {
	const [current, change] = useOpenState(open, defaultOpen, onOpenChange);
	return (
		<OpenContext.Provider value={current}>
			<MenuPrimitive.Root
				data-slot="dropdown-menu"
				open={current}
				onOpenChange={change}
				{...props}
			/>
		</OpenContext.Provider>
	);
}

function DropdownMenuPortal({
	...props
}: Readonly<MenuPrimitive.Portal.Props>) {
	return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />;
}

type TriggerVariant = "ghost" | "primary" | "floating" | "row";

const TRIGGER: Record<TriggerVariant, string> = {
	ghost:
		"flex min-h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md px-2 font-body-sm text-icon hover:bg-surface-hovered focus-visible:outline-2 focus-visible:outline-border-focused data-popup-open:bg-surface-pressed",
	primary: buttonVariants({ variant: "primary" }).root({
		class:
			"w-auto link-button link-button-primary data-popup-open:bg-background-brand-bold-pressed",
	}),
	floating:
		"fixed right-4 bottom-4 z-40 flex size-11 cursor-pointer items-center justify-center rounded-full bg-background-brand-bold text-icon-inverse shadow-overlay [&_svg]:size-7 hover:bg-background-brand-bold-hovered focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focused data-popup-open:bg-background-brand-bold-pressed",
	row: "flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-1 font-body-sm text-text-primary hover:bg-surface-overlay-hovered focus-visible:outline-2 focus-visible:outline-border-focused data-popup-open:bg-surface-overlay-hovered",
};

// Without `variant` the trigger is bare: the caller styles it and gives its
// children (Picker). With `variant` it is one of the shared looks and shows:
// - text only: `label` alone (no `icon`);
// - icon and text: `icon` before `label`;
// - icon only: `icon` with `iconOnly`, `label` becoming its accessible name.
// `primary` adds a down chevron after the label, `row` a right chevron.
// `floating` is the round button fixed at the bottom right; open it upward.
function DropdownMenuTrigger({
	variant,
	icon,
	label,
	iconOnly = false,
	className,
	children,
	onKeyDown,
	...props
}: Readonly<
	MenuPrimitive.Trigger.Props & {
		variant?: TriggerVariant;
		icon?: React.ReactNode;
		label?: string;
		iconOnly?: boolean;
	}
>) {
	const hideLabel = iconOnly && icon !== undefined;
	return (
		<MenuPrimitive.Trigger
			data-slot="dropdown-menu-trigger"
			aria-label={hideLabel ? label : undefined}
			className={
				variant
					? cn(
							TRIGGER[variant],
							typeof className === "string" ? className : undefined,
						)
					: className
			}
			onKeyDown={(event) => {
				onKeyDown?.(event);
				// Enter opens on keydown, as a native button does, without relying
				// on the browser to turn the key into a click
				if (event.defaultPrevented || event.key !== "Enter" || event.repeat)
					return;
				event.preventDefault();
				event.currentTarget.click();
			}}
			{...props}
		>
			{variant ? (
				<>
					{icon}
					{!hideLabel && label && <span>{label}</span>}
					{variant === "primary" && !hideLabel && label && (
						<ChevronDownIcon aria-hidden="true" className="size-4" />
					)}
					{variant === "row" && (
						<ChevronRightIcon
							aria-hidden="true"
							className="ml-auto size-4 text-icon-subtle"
						/>
					)}
				</>
			) : (
				children
			)}
		</MenuPrimitive.Trigger>
	);
}

function DropdownMenuLinkItem({
	className,
	closeOnClick = true,
	inset,
	...props
}: MenuPrimitive.LinkItem.Props & {
	inset?: boolean;
}) {
	return (
		<MenuPrimitive.LinkItem
			data-slot="dropdown-menu-link-item"
			data-inset={inset}
			closeOnClick={closeOnClick}
			className={cn(
				"relative flex cursor-default items-center gap-1.5 rounded-sm px-1.5 py-1 font-body-sm text-text-primary outline-hidden select-none data-highlighted:bg-surface-overlay-hovered active:bg-surface-overlay-pressed data-inset:pl-7 data-disabled:pointer-events-none data-disabled:text-text-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		/>
	);
}

function DropdownMenuContent({
	align = "start",
	alignOffset = 0,
	side = "bottom",
	sideOffset = 4,
	className,
	...props
}: MenuPrimitive.Popup.Props &
	Pick<
		MenuPrimitive.Positioner.Props,
		"align" | "alignOffset" | "side" | "sideOffset"
	>) {
	const open = React.useContext(OpenContext);
	const reducedMotion = useReducedMotion();
	const hidden = { opacity: 0, scale: reducedMotion ? 1 : 0.96 };
	return (
		<AnimatePresence>
			{open && (
				<MenuPrimitive.Portal keepMounted>
					<MenuPrimitive.Positioner
						className="isolate z-50 outline-none"
						align={align}
						alignOffset={alignOffset}
						side={side}
						sideOffset={sideOffset}
					>
						<MenuPrimitive.Popup
							data-slot="dropdown-menu-content"
							className={cn(
								"z-50 max-h-(--available-height) w-auto min-w-[max(var(--anchor-width),8rem)] origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-md bg-surface-overlay p-1 text-text-primary shadow-overlay outline-none",
								className,
							)}
							render={(popupProps, state) => (
								<motion.div
									{...(popupProps as HTMLMotionProps<"div">)}
									initial={hidden}
									animate={{ opacity: 1, scale: 1 }}
									exit={hidden}
									transition={
										reducedMotion || state.instant
											? { duration: 0 }
											: {
													type: "spring",
													stiffness: 500,
													damping: 35,
													mass: 0.7,
												}
									}
								/>
							)}
							{...props}
						/>
					</MenuPrimitive.Positioner>
				</MenuPrimitive.Portal>
			)}
		</AnimatePresence>
	);
}

function DropdownMenuGroup({ ...props }: MenuPrimitive.Group.Props) {
	return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

function DropdownMenuLabel({
	className,
	inset,
	...props
}: MenuPrimitive.GroupLabel.Props & {
	inset?: boolean;
}) {
	return (
		<MenuPrimitive.GroupLabel
			data-slot="dropdown-menu-label"
			data-inset={inset}
			className={cn(
				"px-1.5 py-1 font-body-xs text-text-secondary data-inset:pl-7",
				className,
			)}
			{...props}
		/>
	);
}

// `description` is a second, quieter line, such as why the item is disabled.
function DropdownMenuItem({
	className,
	inset,
	variant = "default",
	description,
	children,
	...props
}: MenuPrimitive.Item.Props & {
	inset?: boolean;
	variant?: "default" | "destructive";
	description?: string;
}) {
	const id = React.useId();
	return (
		<MenuPrimitive.Item
			data-slot="dropdown-menu-item"
			data-inset={inset}
			data-variant={variant}
			aria-labelledby={description ? `${id}-label` : undefined}
			aria-describedby={description ? `${id}-description` : undefined}
			className={cn(
				"group/dropdown-menu-item relative flex cursor-default items-center gap-1.5 rounded-sm px-1.5 py-1 font-body-sm text-text-primary outline-hidden select-none not-data-[variant=destructive]:data-highlighted:bg-surface-overlay-hovered not-data-[variant=destructive]:active:bg-surface-overlay-pressed data-[variant=destructive]:not-data-disabled:text-text-status-danger-bolder data-[variant=destructive]:data-highlighted:bg-background-status-danger-subtler data-inset:pl-7 data-disabled:pointer-events-none data-disabled:text-text-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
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
		</MenuPrimitive.Item>
	);
}

function DropdownMenuSub({
	open,
	defaultOpen,
	onOpenChange,
	...props
}: MenuPrimitive.SubmenuRoot.Props) {
	const [current, change] = useOpenState(open, defaultOpen, onOpenChange);
	return (
		<OpenContext.Provider value={current}>
			<MenuPrimitive.SubmenuRoot
				data-slot="dropdown-menu-sub"
				open={current}
				onOpenChange={change}
				{...props}
			/>
		</OpenContext.Provider>
	);
}

function DropdownMenuSubTrigger({
	className,
	inset,
	children,
	...props
}: MenuPrimitive.SubmenuTrigger.Props & {
	inset?: boolean;
}) {
	return (
		<MenuPrimitive.SubmenuTrigger
			data-slot="dropdown-menu-sub-trigger"
			data-inset={inset}
			className={cn(
				"flex cursor-default items-center gap-1.5 rounded-sm px-1.5 py-1 font-body-sm text-text-primary outline-hidden select-none data-highlighted:bg-surface-overlay-hovered data-popup-open:bg-surface-overlay-hovered data-inset:pl-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			{children}
			<ChevronRightIcon
				aria-hidden="true"
				className="ml-auto text-icon-subtle"
			/>
		</MenuPrimitive.SubmenuTrigger>
	);
}

function DropdownMenuSubContent({
	align = "start",
	alignOffset = -3,
	side = "right",
	sideOffset = 0,
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
	return (
		<DropdownMenuContent
			data-slot="dropdown-menu-sub-content"
			className={cn("w-auto min-w-24", className)}
			align={align}
			alignOffset={alignOffset}
			side={side}
			sideOffset={sideOffset}
			{...props}
		/>
	);
}

function DropdownMenuCheckboxItem({
	className,
	children,
	checked,
	inset,
	...props
}: MenuPrimitive.CheckboxItem.Props & {
	inset?: boolean;
}) {
	return (
		<MenuPrimitive.CheckboxItem
			data-slot="dropdown-menu-checkbox-item"
			data-inset={inset}
			className={cn(
				"relative flex cursor-default items-center gap-1.5 rounded-sm py-1 pr-8 pl-1.5 font-body-sm text-text-primary outline-hidden select-none data-highlighted:bg-surface-overlay-hovered active:bg-surface-overlay-pressed data-inset:pl-7 data-disabled:pointer-events-none data-disabled:text-text-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			checked={checked}
			{...props}
		>
			<span
				className="pointer-events-none absolute right-2 flex items-center justify-center"
				data-slot="dropdown-menu-checkbox-item-indicator"
			>
				<MenuPrimitive.CheckboxItemIndicator>
					<CheckIcon aria-hidden="true" className="text-icon-selected" />
				</MenuPrimitive.CheckboxItemIndicator>
			</span>
			{children}
		</MenuPrimitive.CheckboxItem>
	);
}

function DropdownMenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
	return (
		<MenuPrimitive.RadioGroup
			data-slot="dropdown-menu-radio-group"
			{...props}
		/>
	);
}

function DropdownMenuRadioItem({
	className,
	children,
	inset,
	...props
}: MenuPrimitive.RadioItem.Props & {
	inset?: boolean;
}) {
	return (
		<MenuPrimitive.RadioItem
			data-slot="dropdown-menu-radio-item"
			data-inset={inset}
			className={cn(
				"relative flex cursor-default items-center gap-1.5 rounded-sm py-1 pr-8 pl-1.5 font-body-sm text-text-primary outline-hidden select-none data-highlighted:bg-surface-overlay-hovered active:bg-surface-overlay-pressed data-inset:pl-7 data-disabled:pointer-events-none data-disabled:text-text-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			<span
				className="pointer-events-none absolute right-2 flex items-center justify-center"
				data-slot="dropdown-menu-radio-item-indicator"
			>
				<MenuPrimitive.RadioItemIndicator>
					<CheckIcon aria-hidden="true" className="text-icon-selected" />
				</MenuPrimitive.RadioItemIndicator>
			</span>
			{children}
		</MenuPrimitive.RadioItem>
	);
}

function DropdownMenuSeparator({
	className,
	...props
}: MenuPrimitive.Separator.Props) {
	return (
		<MenuPrimitive.Separator
			data-slot="dropdown-menu-separator"
			className={cn("-mx-1 my-1 h-px bg-border", className)}
			{...props}
		/>
	);
}

function DropdownMenuShortcut({
	className,
	...props
}: React.ComponentProps<"span">) {
	return (
		<span
			data-slot="dropdown-menu-shortcut"
			className={cn(
				"ml-auto font-body-xs tracking-widest text-text-secondary",
				className,
			)}
			{...props}
		/>
	);
}

export {
	DropdownMenu,
	DropdownMenuPortal,
	DropdownMenuTrigger,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuLabel,
	DropdownMenuItem,
	DropdownMenuCheckboxItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuSub,
	DropdownMenuSubTrigger,
	DropdownMenuSubContent,
	DropdownMenuLinkItem,
};
