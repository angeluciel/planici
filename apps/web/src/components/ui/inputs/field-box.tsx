"use client";

import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, type Ref, useState } from "react";
import { springs } from "@/utils/motion";

type FieldBoxProps = {
	// the `textfield` slot of inputVariants
	className: string;
	disabled?: boolean;
	ref?: Ref<HTMLDivElement>;
	children: ReactNode;
};

// The box around a field's control. A render that changes its size animates from the
// old size to the new one, and its ring fades in while the focus is inside. Its
// children go in a FieldSlot, so the resize does not stretch them.
// The border and background colors change in CSS.
export function FieldBox({
	className,
	disabled = false,
	ref,
	children,
}: Readonly<FieldBoxProps>) {
	const reducedMotion = useReducedMotion();
	const [focused, setFocused] = useState(false);
	// a control that is disabled while focused may not report its blur
	if (disabled && focused) setFocused(false);

	return (
		<motion.div
			ref={ref}
			layout={reducedMotion ? false : "size"}
			transition={{ layout: springs.smooth }}
			className={className}
			// the same as rounded-md: Motion only keeps inline corners round in a resize
			style={{ borderRadius: 6 }}
			onFocus={() => setFocused(true)}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) {
					setFocused(false);
				}
			}}
		>
			<motion.span
				aria-hidden="true"
				data-slot="focus-ring"
				className="pointer-events-none absolute -inset-px rounded-md ring-3 ring-background-brand-subtler"
				initial={false}
				animate={{ opacity: focused ? 1 : 0 }}
				transition={springs.snappy}
			/>
			{children}
		</motion.div>
	);
}

// A child of FieldBox: moves with a resize and keeps its own proportions.
export function FieldSlot({
	className,
	children,
}: Readonly<{ className?: string; children: ReactNode }>) {
	const reducedMotion = useReducedMotion();

	return (
		<motion.div
			layout={reducedMotion ? false : "position"}
			transition={{ layout: springs.smooth }}
			className={className}
		>
			{children}
		</motion.div>
	);
}

// A field's icon. Another icon in its place fades in over the old one; `flipped`
// turns it upside down (the arrow of an open list).
export function FieldIcon({
	icon: Icon,
	flipped = false,
}: Readonly<{ icon: LucideIcon; flipped?: boolean }>) {
	const reducedMotion = useReducedMotion();
	const away = { opacity: 0, scale: reducedMotion ? 1 : 0.6 };

	return (
		<span aria-hidden="true" className="grid size-4">
			<AnimatePresence initial={false}>
				<motion.span
					key={Icon.displayName}
					className="col-start-1 row-start-1 size-4"
					initial={away}
					animate={{ opacity: 1, scale: 1, rotate: flipped ? 180 : 0 }}
					exit={away}
					transition={
						reducedMotion
							? { ...springs.snappy, rotate: { duration: 0 } }
							: springs.snappy
					}
				>
					<Icon className="size-4" />
				</motion.span>
			</AnimatePresence>
		</span>
	);
}
