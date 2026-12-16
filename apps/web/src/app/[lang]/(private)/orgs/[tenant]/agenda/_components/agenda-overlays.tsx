"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { XIcon } from "lucide-react";
import type { ReactNode, RefObject } from "react";

// The shared Popover with one change: it is not modal, so the agenda stays in the
// accessibility tree behind it, where the shared one marks the whole page inert.

const CLOSE_BUTTON =
	"flex shrink-0 cursor-pointer items-center justify-center rounded-md text-icon-subtle hover:bg-surface-overlay-hovered focus-visible:outline-2 focus-visible:outline-border-focused";

// The details popover's frame: next to its block, closed by Fechar, Escape or a
// press outside it (4.3 step 4).
export function AgendaPopover({
	onClose,
	anchor,
	title,
	closeLabel,
	children,
}: Readonly<{
	onClose: () => void;
	anchor: RefObject<Element | null> | (() => Element | null);
	title: ReactNode;
	closeLabel: string;
	children: ReactNode;
}>) {
	return (
		<BasePopover.Root
			open
			modal={false}
			onOpenChange={(next) => {
				if (!next) onClose();
			}}
		>
			<BasePopover.Portal>
				<BasePopover.Backdrop
					role="presentation"
					className="fixed inset-0 z-40"
					onClick={onClose}
				/>
				<BasePopover.Positioner
					anchor={anchor}
					side="right"
					align="start"
					sideOffset={16}
					collisionPadding={16}
					className="z-40"
				>
					<BasePopover.Popup className="relative flex max-h-(--available-height) w-72 flex-col gap-1 overflow-y-auto rounded-lg border border-border-bold bg-surface-overlay px-1.5 pb-1 pt-3 text-text-primary shadow-overlay focus:outline-none">
						<BasePopover.Title className="pr-8 pl-2 pb-1 font-heading-2xs font-medium text-text-bold">
							{title}
						</BasePopover.Title>
						{children}
						<BasePopover.Close
							aria-label={closeLabel}
							className={`${CLOSE_BUTTON} absolute top-2 right-2 size-7 rounded-full`}
						>
							<XIcon aria-hidden="true" className="size-4" />
						</BasePopover.Close>
					</BasePopover.Popup>
				</BasePopover.Positioner>
			</BasePopover.Portal>
		</BasePopover.Root>
	);
}
