"use client";

import { type RefObject, useLayoutEffect, useRef, useState } from "react";

// Where focus goes when a dialog closes (SPEC-0020 §4 step 6). Base UI returns
// focus only once the exit ends, so the dialog moves it itself, as it starts to
// leave.

// The control last focused or pressed. Needed when a dialog opens with nothing
// focused: a button disabled while its request runs loses focus, and Safari
// does not focus a button on press.
let lastControl: HTMLElement | null = null;
if (typeof document !== "undefined") {
	document.addEventListener("focusin", (event) => {
		if (event.target instanceof HTMLElement) lastControl = event.target;
	});
	document.addEventListener("focusout", (event) => {
		const disabled =
			event.target instanceof Element && event.target.matches(":disabled");
		if (event.relatedTarget === null && !disabled) lastControl = null;
	});
	document.addEventListener(
		"click",
		(event) => {
			const control =
				event.target instanceof Element &&
				event.target.closest<HTMLElement>(
					'button, a[href], [role^="menuitem"]',
				);
			if (control) lastControl = control;
		},
		true,
	);
}

type Origin = {
	opener: HTMLElement | null;
	// the page the dialog opened on, to tell when its action opened another
	path: string;
	heading: HTMLElement | null;
	headingText: string | null;
};

function captureOrigin(): Origin | null {
	if (typeof document === "undefined") return null;
	const heading = findHeading();
	return {
		opener: menuButtonOf(focusedElement() ?? lastControl),
		path: window.location.pathname,
		heading,
		headingText: heading?.textContent ?? null,
	};
}

function focusedElement(): HTMLElement | null {
	const active = document.activeElement;
	return active instanceof HTMLElement && active !== document.body
		? active
		: null;
}

// A menu's item leaves the page with the menu: the button that opened the menu
// stands for it. The button of a submenu is itself an item of a menu.
function menuButtonOf(element: HTMLElement | null): HTMLElement | null {
	let control = element;
	let menu = control?.closest('[role="menu"]');
	while (menu) {
		const button = document.getElementById(
			menu.getAttribute("aria-labelledby") ?? "",
		);
		if (!button) break;
		control = button;
		menu = button.closest('[role="menu"]');
	}
	return control;
}

// Login, register and create-organization have a heading but no <main>.
function findHeading(): HTMLElement | null {
	return (
		document.querySelector<HTMLElement>("main h1") ??
		[...document.querySelectorAll<HTMLElement>("h1")].find(
			(heading) => !heading.closest('[role="dialog"]'),
		) ??
		null
	);
}

function focusPlace(place: HTMLElement | null): HTMLElement | null {
	if (!place) return null;
	if (!place.hasAttribute("tabindex")) place.setAttribute("tabindex", "-1");
	place.focus({ preventScroll: true });
	return place;
}

const focusPage = () =>
	focusPlace(findHeading() ?? document.querySelector<HTMLElement>("main"));

let stopWatching: () => void = () => undefined;

function restoreFocus(
	origin: Origin,
	popup: HTMLElement | null,
	modal: boolean,
) {
	stopWatching();
	let { path, heading, headingText } = origin;
	const { opener } = origin;
	// the element this module gave focus to
	let place: HTMLElement | null = null;

	const followPage = () => {
		const next = findHeading();
		// the new page may still be loading, with the old heading or none
		if (!next) return;
		if (next === heading && next.textContent === headingText) return;
		path = window.location.pathname;
		heading = next;
		headingText = next.textContent;
		const focused = focusedElement();
		// a page that focuses something of its own keeps it there
		if (
			focused === null ||
			focused === place ||
			popup?.contains(focused) ||
			focused === opener
		) {
			place = focusPlace(next);
		}
	};

	const focused = focusedElement();
	// Focus outside a modal dialog was put there by the code that closed it,
	// such as on the field an error belongs to.
	const placedByCaller =
		modal &&
		focused !== null &&
		!popup?.contains(focused) &&
		!focused.hasAttribute("data-base-ui-focus-guard");

	if (window.location.pathname !== path) {
		followPage();
	} else if (placedByCaller) {
		place = focused;
	} else if (opener?.isConnected && opener.closest("[inert]")) {
		// in a panel that is closing too: its own focus rule comes first
		place = opener;
	} else {
		if (opener?.isConnected) opener.focus({ preventScroll: true });
		place = opener && focusedElement() === opener ? opener : focusPage();
	}

	// Until the user acts, follow what the dialog's action still changes: the
	// page, or the place that has focus, such as the row of a deleted record.
	let timer: ReturnType<typeof setTimeout> | undefined;
	const check = () => {
		if (window.location.pathname !== path) followPage();
		else if (focusedElement() === null && place && !place.isConnected) {
			place = focusPage();
		}
	};
	const observer = new MutationObserver(() => {
		// after the focus rules of whatever made the change
		clearTimeout(timer);
		timer = setTimeout(check);
	});
	observer.observe(document.body, { childList: true, subtree: true });
	const stop = () => {
		clearTimeout(timer);
		observer.disconnect();
		window.removeEventListener("pointerdown", stop, true);
		window.removeEventListener("keydown", stop, true);
	};
	window.addEventListener("pointerdown", stop, true);
	window.addEventListener("keydown", stop, true);
	stopWatching = stop;
}

// `open` is false as soon as the dialog starts to leave. A dialog removed
// without an exit, because the page changed, counts as closed too.
export function useDialogFocus(
	open: boolean,
	modal: boolean,
	popup: RefObject<HTMLElement | null>,
) {
	// read while rendering, before the popup takes focus
	const [origin, setOrigin] = useState(captureOrigin);
	const [wasOpen, setWasOpen] = useState(open);
	if (wasOpen !== open) {
		setWasOpen(open);
		if (open) setOrigin(captureOrigin());
	}

	const isOpen = useRef(false);
	useLayoutEffect(() => {
		if (!open || !origin) return;
		isOpen.current = true;
		stopWatching();
		return () => {
			isOpen.current = false;
			// Strict Mode runs this effect twice: the dialog is then still open
			queueMicrotask(() => {
				if (!isOpen.current) restoreFocus(origin, popup.current, modal);
			});
		};
	}, [open, origin, modal, popup]);
}
