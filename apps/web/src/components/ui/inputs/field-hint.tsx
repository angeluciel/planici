"use client";

import { CircleAlert } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { durations, springs } from "@/utils/motion";
import { type FieldStatus, inputVariants } from "./input-variants";

type FieldHintProps = {
	id: string;
	status?: FieldStatus;
	disabled?: boolean;
	// the help text or the error; nothing keeps the line's height
	text?: string;
};

// one line of the message, in px: a longer one opens from it
const LINE = 16;

// The line under a field. A new message replaces the old one; one line fits the space
// kept for it, and a longer one opens to its height.
export function FieldHint({
	id,
	status = "default",
	disabled = false,
	text,
}: Readonly<FieldHintProps>) {
	const reducedMotion = useReducedMotion();
	const s = inputVariants({ status, disabled });

	return (
		<p
			id={id}
			className={s.hint()}
			role={status === "error" ? "alert" : undefined}
			aria-live="polite"
		>
			<AnimatePresence mode="wait" initial={false}>
				{text && (
					<motion.span
						key={`${status}-${text}`}
						className="flex items-start gap-1"
						initial={{
							opacity: 0,
							y: reducedMotion ? 0 : -4,
							height: reducedMotion ? "auto" : LINE,
						}}
						animate={{ opacity: 1, y: 0, height: "auto" }}
						exit={{
							opacity: 0,
							height: reducedMotion ? "auto" : LINE,
							transition: { duration: durations.instant },
						}}
						transition={springs.smooth}
					>
						{!disabled && status === "error" && (
							<motion.span
								className={s.hintIcon()}
								initial={{ scale: reducedMotion ? 1 : 0.6 }}
								animate={{ scale: 1 }}
								transition={springs.playful}
							>
								<CircleAlert aria-hidden="true" className="size-4" />
							</motion.span>
						)}
						{!disabled && status === "success" && (
							<DrawnCheck
								className={s.hintIcon()}
								still={Boolean(reducedMotion)}
							/>
						)}
						{text}
					</motion.span>
				)}
			</AnimatePresence>
		</p>
	);
}

// Lucide's circle-check, with a check that draws itself once.
function DrawnCheck({
	className,
	still,
}: Readonly<{ className: string; still: boolean }>) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			className={className}
		>
			<circle cx="12" cy="12" r="10" />
			<motion.path
				d="m9 12 2 2 4-4"
				initial={{ pathLength: still ? 1 : 0 }}
				animate={{ pathLength: 1 }}
				transition={{ duration: durations.normal, ease: "easeOut" }}
			/>
		</svg>
	);
}
