"use client";

import { useTranslations } from "next-intl";
import { type RefObject, useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/ui/overlays/sheet";
import { useWideNav } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { durations } from "@/utils/motion";
import { SidebarContent } from "./content";
import {
	closedByKeyboard,
	SidebarModeMenu,
	SidebarModeOptions,
	SidebarModeTrigger,
} from "./sidebar-mode-menu";
import type { SidebarMode } from "./use-sidebar-mode";

const WIDTH_TRANSITION = { transitionDuration: `${durations.normal}s` };

type SidebarProps = {
	mode: SidebarMode;
	onModeChange: (mode: SidebarMode) => void;
	isSidebarOpen: boolean;
	onClose: () => void;
	// the header's menu button, where focus returns when the sheet closes
	navButtonRef: RefObject<HTMLButtonElement | null>;
};

export default function Sidebar({
	mode,
	onModeChange,
	isSidebarOpen,
	onClose,
	navButtonRef,
}: Readonly<SidebarProps>) {
	const t = useTranslations();
	const wide = useWideNav();
	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const [menuOpen, setMenuOpen] = useState(false);
	const modeRowRef = useRef<HTMLButtonElement>(null);
	const menuClosedByKeyboard = useRef(false);
	// the open menu holds the sidebar open, so its row does not move away from it
	const expanded =
		mode === "expanded" ||
		(mode === "hover" && (hovered || focused || menuOpen));

	// the sheet is for narrow screens: widening closes it (AC-0008-39)
	useEffect(() => {
		if (wide) onClose();
	}, [wide, onClose]);

	// the menu goes with the sidebar, which narrow screens do not show
	useEffect(() => {
		if (!wide) setMenuOpen(false);
	}, [wide]);

	// Escape, an outside press, swiping down and the close button return focus to the
	// menu button; Base UI does not after an outside tap on some phones (P-9).
	// Choosing an entry closes through onNavigate and does not refocus.
	function closeAndRefocus() {
		onClose();
		requestAnimationFrame(() =>
			navButtonRef.current?.focus({ preventScroll: true }),
		);
	}

	// A mouse press on the row focuses it after the menu closes, and focus alone
	// would hold the sidebar open once the pointer is gone (SPEC-0021 §4 step 6).
	function releaseModeRow() {
		requestAnimationFrame(() => {
			if (document.activeElement === modeRowRef.current)
				modeRowRef.current?.blur();
		});
	}

	return (
		<>
			<SidebarModeMenu
				open={menuOpen && wide}
				onOpenChange={(next, details) => {
					setMenuOpen(next);
					if (next) return;
					menuClosedByKeyboard.current = closedByKeyboard(details);
					if (!menuClosedByKeyboard.current) releaseModeRow();
				}}
			>
				<div
					className={cn(
						"relative z-40 hidden shrink-0 transition-[width] ease-out motion-reduce:transition-none md:block self-stretch",
						mode === "expanded" ? "w-52" : "w-12",
					)}
					style={WIDTH_TRANSITION}
				>
					<aside
						aria-label={t("shell.sidebar.label")}
						data-state={expanded ? "expanded" : "collapsed"}
						data-mode={mode}
						onPointerEnter={(event) => {
							if (event.pointerType !== "touch") setHovered(true);
						}}
						onPointerLeave={() => setHovered(false)}
						onFocusCapture={() => setFocused(true)}
						onBlurCapture={(event) => {
							if (!event.currentTarget.contains(event.relatedTarget))
								setFocused(false);
						}}
						className={cn(
							"absolute inset-y-0 left-0 flex flex-col border-r border-border bg-surface px-2 transition-[width] ease-out motion-reduce:transition-none",
							expanded ? "w-52" : "w-12",
							mode === "hover" && expanded && "shadow-overlay",
						)}
						style={WIDTH_TRANSITION}
					>
						<SidebarContent expanded={expanded} />
						<div className="shrink-0 border-t border-border py-2">
							<SidebarModeTrigger ref={modeRowRef} expanded={expanded} />
						</div>
					</aside>
				</div>
				<SidebarModeOptions
					mode={mode}
					onModeChange={onModeChange}
					finalFocus={() => menuClosedByKeyboard.current}
				/>
			</SidebarModeMenu>

			<Sheet
				open={isSidebarOpen && !wide}
				onClose={closeAndRefocus}
				title={t("shell.nav.title")}
				closeLabel={t("common.close")}
				finalFocus={navButtonRef}
			>
				<SidebarContent expanded onNavigate={onClose} />
			</Sheet>
		</>
	);
}
