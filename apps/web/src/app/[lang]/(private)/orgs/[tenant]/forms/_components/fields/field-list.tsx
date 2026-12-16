"use client";

import type { Field } from "@planici/schemas";
import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
	type FieldErrors,
	get,
	type UseFormReturn,
	useFieldArray,
	useWatch,
} from "react-hook-form";
import { Button } from "@/components/ui/actions/button";
import { useToast } from "@/components/ui/feedback/toast";
import { Popover } from "@/components/ui/overlays/popover";
import { Sheet } from "@/components/ui/overlays/sheet";
import { useWideScreen } from "@/hooks/use-media-query";
import type { FormDraft } from "../../_lib/draft";
import {
	FieldCard,
	type RowErrors,
	slotHasControl,
} from "./field-card/field-card";
import type { FieldErrorSlot } from "./field-error-target";
import { type DraftField, MAX_FIELDS, newField } from "./field-model";
import { FieldReorder } from "./field-reorder";
import { FieldSettings, type PanelContent } from "./field-settings";

export type FieldReveal = {
	index: number;
	slot: FieldErrorSlot;
	message: string;
	nonce: number;
};

type Props = {
	form: UseFormReturn<FormDraft>;
	original: readonly Field[];
	text: (key: string | undefined) => string | undefined;
	errors: FieldErrors<FormDraft>["fields"];
	disabled?: boolean;
	reveal?: FieldReveal | null;
};

type PanelFocus = FieldErrorSlot | "label";

type CloseFocus = { kind: "card" } | { kind: "removed"; index: number };

const COVER = "[data-card-activate]";

type CardFocus = { key: string; selector: string };

function slotSelector(slot: PanelFocus): string {
	if (typeof slot === "object")
		return `[data-error-slot="option-${slot.option}"]`;
	if (slot === "options") {
		return '[data-error-slot^="option-"], [data-error-slot="add-option"]';
	}
	return `[data-error-slot="${slot}"]`;
}

export function FieldList({
	form,
	original,
	text,
	errors,
	disabled = false,
	reveal = null,
}: Readonly<Props>) {
	const t = useTranslations("forms.fields");
	const toast = useToast();
	const wide = useWideScreen();
	const listId = useId();
	const panelId = `${listId}-panel`;
	const { control } = form;
	const {
		fields: rows,
		append,
		remove,
		move,
	} = useFieldArray({
		control,
		name: "fields",
		keyName: "rowKey",
	});
	const values = (useWatch({ control, name: "fields" }) ?? []) as DraftField[];

	const listRef = useRef<HTMLUListElement>(null);
	const addRef = useRef<HTMLDivElement>(null);
	const panelRef = useRef<HTMLDivElement>(null);
	const cardEls = useRef(new Map<string, HTMLLIElement>());
	const cardRefs = useRef(
		new Map<string, (element: HTMLLIElement | null) => void>(),
	);
	const panelFocus = useRef<PanelFocus>("label");
	const lastOpen = useRef<string | null>(null);
	const closeFocus = useRef<CloseFocus>({ kind: "card" });
	const pendingFocus = useRef<CardFocus | null>(null);

	const [open, setOpen] = useState<string | null>(null);
	// what the panel last showed of a field that left the list: the panel closes
	// after the dialog that confirmed the removal, so the dialog can play its exit
	const [removed, setRemoved] = useState<PanelContent | null>(null);
	const [removedAnchor, setRemovedAnchor] = useState<{
		current: Element | null;
	}>({ current: null });
	const [addedNew, setAddedNew] = useState(false);
	const [selectKey, setSelectKey] = useState<string | null>(null);

	const count = values.length;
	const atLimit = count >= MAX_FIELDS;
	const onlySystem = count > 0 && values.every((row) => row.systemKey);
	const openIndex = rows.findIndex((row) => row.rowKey === open);
	const openField = openIndex >= 0 ? values[openIndex] : undefined;
	const showPanel =
		open !== null && (openField !== undefined || removed !== null);

	function cardRefOf(key: string) {
		let ref = cardRefs.current.get(key);
		if (!ref) {
			ref = (element) => {
				if (element) cardEls.current.set(key, element);
				else cardEls.current.delete(key);
			};
			cardRefs.current.set(key, ref);
		}
		return ref;
	}

	const coverOf = (key: string | null) =>
		(key && cardEls.current.get(key)?.querySelector<HTMLElement>(COVER)) ||
		null;

	function openCard(key: string, focus: PanelFocus = "label") {
		cardEls.current.get(key)?.scrollIntoView?.({ block: "nearest" });
		panelFocus.current = focus;
		lastOpen.current = key;
		closeFocus.current = { kind: "card" };
		setOpen(key);
	}

	function closePanel() {
		// after a removal it closes by itself
		if (!removed) setOpen(null);
	}

	// biome-ignore lint/correctness/useExhaustiveDependencies: runs when a row is appended
	useEffect(() => {
		if (!addedNew) return;
		setAddedNew(false);
		const key = rows.at(-1)?.rowKey;
		if (!key) return;
		setSelectKey(key);
		if (wide)
			pendingFocus.current = { key, selector: '[data-error-slot="label"]' };
		else openCard(key);
	}, [addedNew, rows.length]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: runs once per save
	useLayoutEffect(() => {
		if (!reveal) return;
		const key = rows[reveal.index]?.rowKey;
		const field = values[reveal.index];
		if (!key || !field) return;
		const { slot } = reveal;
		if (slotHasControl(slot, field, wide)) {
			openCard(key, slot);
			return;
		}
		if (!wide) toast.show(text(reveal.message) ?? reveal.message, "danger");
		setOpen(null);
		// on wide screens the label and the description are edited on the card
		const onCard = wide && (slot === "label" || slot === "helpText");
		pendingFocus.current = {
			key,
			selector: onCard ? `[data-error-slot="${slot}"]` : COVER,
		};
	}, [reveal]);

	useEffect(() => {
		const target = pendingFocus.current;
		if (!target) return;
		if (!rows.some((row) => row.rowKey === target.key)) {
			pendingFocus.current = null;
			return;
		}
		const element = cardEls.current
			.get(target.key)
			?.querySelector<HTMLElement>(target.selector);
		if (!element) return;
		pendingFocus.current = null;
		element.focus();
	});

	function panelAnchor(): Element | null {
		return (open && cardEls.current.get(open)) || null;
	}

	function focusInPanel(): HTMLElement | boolean {
		return (
			panelRef.current?.querySelector<HTMLElement>(
				slotSelector(panelFocus.current),
			) ?? true
		);
	}

	function focusOnClose(): HTMLElement | false {
		const target = closeFocus.current;
		if (target.kind === "card") return coverOf(lastOpen.current) ?? false;
		// the next card, else the previous one, else [Novo campo]
		const items = listRef.current?.children;
		const next = items?.[target.index] ?? items?.[target.index - 1];
		return (
			next?.querySelector<HTMLElement>(COVER) ??
			addRef.current?.querySelector<HTMLElement>("button") ??
			false
		);
	}

	function publishedOf(row: DraftField): Field | undefined {
		if (row.replaces) return row.replaces;
		return row.id ? original.find((field) => field.id === row.id) : undefined;
	}

	function answersOf(row: DraftField): number {
		return publishedOf(row)?.valueCount ?? 0;
	}

	function setRow(index: number, next: DraftField) {
		form.setValue(`fields.${index}`, next, {
			shouldDirty: true,
			shouldTouch: true,
		});
		form.clearErrors(`fields.${index}` as never);
	}

	function moveTo(from: number, to: number) {
		if (to < 0 || to >= count || to === from) return;
		move(from, to);
	}

	function removeRow(index: number) {
		closeFocus.current = { kind: "removed", index };
		// the next card takes the removed one's place, so the panel stays beside it
		const cards = listRef.current?.children;
		setRemovedAnchor({ current: cards?.[index + 1] ?? addRef.current });
		setRemoved(contentOf(index));
		remove(index);
	}

	function closeRemoved() {
		setRemoved(null);
		setOpen(null);
	}

	function errorsOf(index: number): RowErrors {
		const at = (key: string) =>
			// `get` needs a keyed object: on a bare array it finds nothing
			text(
				get({ fields: errors }, `fields.${index}.${key}`)?.message as
					| string
					| undefined,
			);
		return {
			top: at("root"),
			label: at("label"),
			type: at("type"),
			required: at("required"),
			sensitive: at("sensitive"),
			helpText: at("helpText"),
			options: at("options.root"),
			option: (j) => at(`options.${j}.label`),
		};
	}

	const listError = text(get(errors, "root.message") as string | undefined);
	const rowId = (key: string) => `${listId}-${key}`;

	function contentOf(index: number): PanelContent | null {
		const field = values[index];
		if (!field) return null;
		return {
			field,
			published: publishedOf(field),
			errors: errorsOf(index),
			index,
			count,
			answers: answersOf(field),
		};
	}

	const content = removed ?? contentOf(openIndex);
	// the removed field's position now belongs to the next one: nothing in the
	// panel may act on it
	const act = (action: () => void) => {
		if (!removed) action();
	};
	const settings = content && open && (
		<div ref={panelRef} inert={removed !== null}>
			<FieldSettings
				key={open}
				{...content}
				baseId={rowId(open)}
				onChange={(next) => act(() => setRow(openIndex, next))}
				onMove={(to) => act(() => moveTo(openIndex, to))}
				onRemove={() => act(() => removeRow(openIndex))}
				onRemoved={closeRemoved}
				showTextInputs={!wide}
				selectOnFocus={open === selectKey}
				onSelected={() => setSelectKey(null)}
			/>
		</div>
	);

	return (
		<div className="flex flex-col gap-3">
			{listError && (
				<p
					role="alert"
					className="font-body-sm font-medium text-text-status-danger"
				>
					{listError}
				</p>
			)}
			<FieldReorder
				ids={rows.map((row) => row.rowKey)}
				move={move}
				// no drag while saving or while a panel is open (§4.4 step 2)
				disabled={disabled || open !== null}
				onTap={(key) => openCard(key)}
			>
				<ul ref={listRef} className="flex flex-col gap-2">
					{rows.map((row, index) => {
						const field = values[index];
						if (!field) return null;
						const key = row.rowKey;
						return (
							<FieldCard
								key={key}
								field={field}
								errors={errorsOf(index)}
								baseId={rowId(key)}
								selected={key === open && showPanel}
								panelId={panelId}
								dragId={key}
								wide={wide}
								saving={disabled}
								cardRef={cardRefOf(key)}
								selectOnFocus={key === selectKey}
								onSelected={() => setSelectKey(null)}
								onActivate={() => openCard(key)}
								onChange={(next) => setRow(index, next)}
							/>
						);
					})}
				</ul>
			</FieldReorder>
			{onlySystem && (
				<p className="font-body-sm text-text-secondary">{t("onlySystem")}</p>
			)}
			<div ref={addRef} className="flex flex-wrap items-center gap-3">
				<Button
					variant="subtle"
					text={t("add")}
					leadingIcon={PlusIcon}
					className="w-auto"
					disabled={atLimit}
					onPress={() => {
						append(newField(t("types.text")), { shouldFocus: false });
						setAddedNew(true);
					}}
				/>
				{atLimit && (
					<p className="font-body-sm text-text-secondary">
						{t("limitReached")}
					</p>
				)}
			</div>

			{wide ? (
				<Popover
					open={showPanel}
					onClose={closePanel}
					// a function is read only when the panel opens, a new ref when it changes
					anchor={removed ? removedAnchor : panelAnchor}
					title={t("panelTitle")}
					closeLabel={t("close")}
					id={panelId}
					initialFocus={focusInPanel}
					finalFocus={focusOnClose}
				>
					{settings}
				</Popover>
			) : (
				<Sheet
					open={showPanel}
					onClose={closePanel}
					title={t("panelTitle")}
					closeLabel={t("close")}
					id={panelId}
					initialFocus={focusInPanel}
					finalFocus={focusOnClose}
				>
					{settings}
				</Sheet>
			)}
		</div>
	);
}
