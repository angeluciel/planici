"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Esc belongs to what is open on top of the list, and to the search box, where
// the browser may clear the text with it (SPEC-0016 §11 P-2).
const OPEN_POPUP =
	'[role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]';
const SEARCH_BOX = 'input[type="search"]';

function escBelongsElsewhere(event: KeyboardEvent): boolean {
	if (document.querySelector(OPEN_POPUP)) return true;
	return event.target instanceof Element && event.target.matches(SEARCH_BOX);
}

// Which row of a wide list is selected (SPEC-0016 R4, R8; SPEC-0018 R4, R8). `resetKey` says what
// the list shows: when it changes, or the selected row leaves `rows`, the
// selection is gone for good, so going back does not select the row again.
// `selectedNameRef` goes on the selected row's name, which gets the focus when
// the professional closes the card.
export function useRowSelection<Row extends { id: string }>(
	rows: readonly Row[],
	resetKey: string,
) {
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const selectedNameRef = useRef<HTMLButtonElement>(null);

	// dropped while rendering, so the card never shows for a list it is not of
	const [shownKey, setShownKey] = useState(resetKey);
	if (shownKey !== resetKey) setShownKey(resetKey);
	const selected =
		shownKey === resetKey
			? (rows.find((row) => row.id === selectedId) ?? null)
			: null;
	if (selectedId !== null && selected === null) setSelectedId(null);

	const close = useCallback(() => {
		selectedNameRef.current?.focus();
		setSelectedId(null);
	}, []);

	const isOpen = selected !== null;
	useEffect(() => {
		if (!isOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.isComposing) return;
			if (!escBelongsElsewhere(event)) close();
		};
		// while capturing: a popup that closes on this Esc is still open here
		document.addEventListener("keydown", onKeyDown, true);
		return () => document.removeEventListener("keydown", onKeyDown, true);
	}, [isOpen, close]);

	return { selected, select: setSelectedId, close, selectedNameRef };
}
