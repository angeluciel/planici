"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { SIDEBAR_STORAGE_KEY } from "@/lib/consent";

export type SidebarMode = "hover" | "expanded" | "collapsed";

function read(): SidebarMode | null {
	try {
		const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
		if (saved === "hover" || saved === "expanded" || saved === "collapsed") {
			return saved;
		}
	} catch {
		// nothing
	}
	return null;
}

function store(mode: SidebarMode) {
	try {
		localStorage.setItem(SIDEBAR_STORAGE_KEY, mode);
	} catch {
		// nothing
	}
}

// `remember`: whether "preferências" cookies are allowed. Without it the choice
// lives only until the page reloads; ThemeConsentSync erases a stored one.
export function useSidebarMode(remember: boolean) {
	const [mode, setMode] = useState<SidebarMode>("hover");
	const remembered = useRef(remember);

	const storeCurrent = useEffectEvent(() => store(mode));

	useEffect(() => {
		const justAllowed = remember && !remembered.current;
		remembered.current = remember;

		if (justAllowed) {
			storeCurrent();
		} else if (remember) {
			const saved = read();
			if (saved) setMode(saved);
		}
	}, [remember]);

	function changeMode(next: SidebarMode) {
		setMode(next);
		if (remember) store(next);
	}

	return { mode, changeMode };
}
