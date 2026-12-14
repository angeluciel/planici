"use client";

import type { Ref } from "react";
import { useRouter } from "@/i18n/navigation";

export type EntityTableActivationOptions = Readonly<{
	selectedId?: string | null;
	// the selected row's name, to move the focus to
	selectedNameRef?: Ref<HTMLButtonElement>;
	// without it no row can be selected, and a click opens the page
	onSelect?: (id: string) => void;
	hrefFor: (id: string) => string;
	lastRef?: (element: HTMLElement | null) => void;
}>;

// One row's part of it: props for `EntityTableRow` and `EntityTableName`.
export type EntityRowActivation = ReturnType<
	ReturnType<typeof useEntityTableActivation>
>;

// What each row of an entity list needs to be selected or opened: a click
// selects it, and a click on the selected row opens its page.
export function useEntityTableActivation(
	rows: readonly { id: string }[],
	{
		selectedId = null,
		selectedNameRef,
		onSelect,
		hrefFor,
		lastRef,
	}: EntityTableActivationOptions,
) {
	const router = useRouter();
	const lastId = rows.at(-1)?.id;
	const selectable = onSelect !== undefined;

	return (id: string) => {
		const href = hrefFor(id);
		const selected = selectable && id === selectedId;
		return {
			row: {
				selected,
				onActivate: () => {
					if (onSelect && !selected) onSelect(id);
					else router.push(href);
				},
				ref: id === lastId ? lastRef : undefined,
			},
			name: {
				href,
				selectable,
				selected,
				buttonRef: id === selectedId ? selectedNameRef : undefined,
			},
		};
	};
}
