"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import {
	AnimatePresence,
	type HTMLMotionProps,
	motion,
	useIsPresent,
	useReducedMotion,
} from "motion/react";
import { type ReactNode, useRef } from "react";
import { useWideScreen } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { durations } from "@/utils/motion";
import { Button } from "../actions/button";
import { useDialogFocus } from "./dialog-focus";

// each one, or the screen's width less 16 px at each side
const WIDTH = {
	sm: "w-[min(24rem,calc(100%-2rem))]",
	md: "w-[min(32rem,calc(100%-2rem))]",
	lg: "w-[min(40rem,calc(100%-2rem))]",
} as const;

type FrameProps = {
	// called for Escape, a backdrop press and the close control
	onClose: () => void;
	// false while a request runs: no close control, and Escape and a backdrop
	// press do nothing
	dismissible?: boolean;
	// false: a press on the backdrop never closes it
	dismissOnBackdrop?: boolean;
	// false: the page behind stays available and focus can leave the dialog
	modal?: boolean;
	width?: keyof typeof WIDTH;
	title: ReactNode;
	description?: ReactNode;
	// the close control's text, or its accessible name where it is an ×
	closeLabel: string;
	children?: ReactNode;
	// action buttons, right aligned
	footer?: ReactNode;
};

// The shared dialog (SPEC-0020). Toggle `open`, or mount it only while open
// inside the caller's own AnimatePresence, with a `key` per record: both play
// the exit. While it leaves, it keeps what it last showed.
export function Dialog({
	open,
	...frame
}: Readonly<FrameProps & { open: boolean }>) {
	const present = useIsPresent();
	return (
		<AnimatePresence propagate>
			{open && present && <Frame key="frame" {...frame} />}
		</AnimatePresence>
	);
}

function Frame({
	onClose,
	dismissible = true,
	dismissOnBackdrop = true,
	modal = true,
	width = "md",
	title,
	description,
	closeLabel,
	children,
	footer,
}: Readonly<FrameProps>) {
	const open = useIsPresent();
	const wide = useWideScreen();
	const reducedMotion = useReducedMotion();
	const popup = useRef<HTMLDivElement>(null);
	useDialogFocus(open, modal, popup);

	const transition = {
		duration: reducedMotion ? durations.instant : durations.normal,
		ease: "easeOut",
	} as const;
	const hidden = { opacity: 0, scale: reducedMotion ? 1 : 0.96 };

	return (
		<BaseDialog.Root
			open={open}
			modal={modal}
			disablePointerDismissal={!dismissible || !dismissOnBackdrop}
			onOpenChange={(next) => {
				if (!next && dismissible) onClose();
			}}
		>
			<BaseDialog.Portal keepMounted>
				<BaseDialog.Backdrop
					// also over a panel that holds this dialog
					forceRender
					inert={!open}
					className={cn(
						"fixed inset-0 z-50 bg-blanket",
						!open && "pointer-events-none",
					)}
					render={(props) => (
						<motion.div
							{...(props as HTMLMotionProps<"div">)}
							// Base UI hides it once closed; Motion removes it after the exit
							hidden={false}
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={transition}
						/>
					)}
				/>
				<BaseDialog.Popup
					ref={popup}
					// useDialogFocus returns focus, as the exit starts
					finalFocus={false}
					inert={!open}
					className={cn(
						"fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg bg-surface-overlay p-6 text-text-primary shadow-overlay focus:outline-none",
						WIDTH[width],
						!open && "pointer-events-none",
					)}
					render={(props) => (
						<motion.div
							{...(props as HTMLMotionProps<"div">)}
							hidden={false}
							initial={hidden}
							animate={{ opacity: 1, scale: 1 }}
							exit={hidden}
							transition={transition}
						/>
					)}
				>
					<div className="flex items-start justify-between gap-4">
						<BaseDialog.Title className="font-heading-xs text-text-bold">
							{title}
						</BaseDialog.Title>
						{dismissible &&
							(wide ? (
								<Button
									variant="subtle"
									text={closeLabel}
									shortcut="Esc"
									className="-my-1.5 w-auto shrink-0"
									onPress={onClose}
								/>
							) : (
								<Button
									variant="subtle"
									leadingIcon={XIcon}
									aria-label={closeLabel}
									className="-my-1.5"
									onPress={onClose}
								/>
							))}
					</div>
					{description && (
						<BaseDialog.Description className="font-body-sm text-text-secondary">
							{description}
						</BaseDialog.Description>
					)}
					{children}
					{footer && (
						<div className="flex flex-wrap justify-end gap-2">{footer}</div>
					)}
				</BaseDialog.Popup>
			</BaseDialog.Portal>
		</BaseDialog.Root>
	);
}
