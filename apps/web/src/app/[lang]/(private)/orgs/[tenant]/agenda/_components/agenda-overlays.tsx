"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { XIcon } from "lucide-react";
import type { ReactNode, RefObject } from "react";

// The agenda's two overlays. They are the shared Dialog and Popover with one change:
// they are not modal, so the agenda stays in the accessibility tree behind them (its
// blocks, its heading, the preview of the new appointment, 4.2 step 7), where the
// shared ones mark the whole page inert.

const CLOSE_BUTTON =
	"flex shrink-0 cursor-pointer items-center justify-center rounded-md text-icon-subtle hover:bg-surface-overlay-hovered focus-visible:outline-2 focus-visible:outline-border-focused";

// The new appointment dialog's frame. Only Voltar, Fechar and Escape close it, never a
// press on the agenda behind (4.2 step 15).
export function AgendaDialog({
	onClose,
	dismissible,
	title,
	closeLabel,
	children,
	footer,
}: Readonly<{
	onClose: () => void;
	// false while a request runs
	dismissible: boolean;
	title: ReactNode;
	closeLabel: string;
	children: ReactNode;
	footer: ReactNode;
}>) {
	return (
		<BaseDialog.Root
			open
			modal={false}
			disablePointerDismissal
			onOpenChange={(next) => {
				if (!next && dismissible) onClose();
			}}
		>
			<BaseDialog.Portal>
				<BaseDialog.Backdrop className="fixed inset-0 z-50 bg-blanket" />
				<BaseDialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg bg-surface-overlay p-6 text-text-primary shadow-overlay focus:outline-none">
					<div className="flex items-start justify-between gap-4">
						<BaseDialog.Title className="font-heading-xs text-text-bold">
							{title}
						</BaseDialog.Title>
						{dismissible && (
							<button
								type="button"
								aria-label={closeLabel}
								onClick={onClose}
								className={`${CLOSE_BUTTON} size-8`}
							>
								<XIcon aria-hidden="true" className="size-5" />
							</button>
						)}
					</div>
					{children}
					<div className="flex flex-wrap justify-end gap-2">{footer}</div>
				</BaseDialog.Popup>
			</BaseDialog.Portal>
		</BaseDialog.Root>
	);
}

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
