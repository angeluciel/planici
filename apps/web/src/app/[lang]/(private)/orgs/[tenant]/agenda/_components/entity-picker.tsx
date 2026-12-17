"use client";

import { ChevronDownIcon } from "lucide-react";
import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { Button } from "@/components/ui/actions/button";
import {
	FieldBox,
	FieldIcon,
	FieldSlot,
} from "@/components/ui/inputs/field-box";
import { FieldHint } from "@/components/ui/inputs/field-hint";
import { inputVariants } from "@/components/ui/inputs/input-variants";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useReachEnd } from "../../_components/list/use-reach-end";
import type { PickerSource } from "./use-picker-list";

const SEARCH_DEBOUNCE_MS = 200;
const MIN_SEARCH = 2;

export type PickerCopy = {
	label: string;
	placeholder: string;
	loading: string;
	error: string;
	retry: string;
	empty: string;
	create: string;
	createHref: string;
	searchHint: string;
	noResults: (q: string) => string;
};

type Props<T extends { id: string }> = Readonly<{
	copy: PickerCopy;
	value: T | null;
	onChange: (value: T | null) => void;
	// the list: called with the search text (2+ characters) and whether the popup is open
	useSource: (q: string | undefined, enabled: boolean) => PickerSource<T>;
	labelOf: (item: T) => string;
	renderItem: (item: T) => ReactNode;
	error?: string;
	id?: string;
}>;

// A search-as-you-type picker over one of the tenant's active lists (4.2 steps 2, 3): an
// ARIA combobox whose popup says what the list is doing (loading, failed, empty, short
// search, no result). The shared Combobox takes a fixed item list, not these states.
export function EntityPicker<T extends { id: string }>({
	copy,
	value,
	onChange,
	useSource,
	labelOf,
	renderItem,
	error,
	id,
}: Props<T>) {
	const autoId = useId();
	const inputId = id ?? autoId;
	const listId = `${inputId}-list`;
	const hintId = `${inputId}-hint`;

	const root = useRef<HTMLDivElement>(null);
	const [text, setText] = useState(() => (value ? labelOf(value) : ""));
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(-1);
	const [debounced, setDebounced] = useState("");

	// a chosen value is not a search: the whole list shows when it is reopened
	const typed = value ? "" : text.trim();
	useEffect(() => {
		const timer = setTimeout(() => setDebounced(typed), SEARCH_DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [typed]);

	const tooShort = typed.length > 0 && typed.length < MIN_SEARCH;
	const q = debounced.length >= MIN_SEARCH ? debounced : undefined;
	const source = useSource(
		tooShort ? undefined : q,
		open && !tooShort && debounced === typed,
	);
	const reachEnd = useReachEnd(source.loadMore);

	function choose(item: T) {
		onChange(item);
		setText(labelOf(item));
		setOpen(false);
		setActive(-1);
	}

	function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "ArrowDown") {
			event.preventDefault();
			if (!open) setOpen(true);
			else setActive((index) => Math.min(index + 1, source.items.length - 1));
		} else if (event.key === "ArrowUp" && open) {
			event.preventDefault();
			setActive((index) => Math.max(index - 1, 0));
		} else if (event.key === "Enter" && open && active >= 0) {
			const item = source.items[active];
			if (item) {
				event.preventDefault();
				choose(item);
			}
		} else if (event.key === "Escape" && open) {
			event.stopPropagation();
			setOpen(false);
		}
	}

	const status = error ? "error" : "default";
	const s = inputVariants({ status });
	const showList = open && !tooShort && source.items.length > 0;
	const listBusy = open && !tooShort && source.pending;

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: closes the popup when focus leaves the field and its popup
		<div
			ref={root}
			className={s.root({ class: "relative min-w-0" })}
			onBlur={(event) => {
				if (!root.current?.contains(event.relatedTarget)) setOpen(false);
			}}
		>
			<label htmlFor={inputId} className={s.label()}>
				{copy.label}
			</label>
			<FieldBox className={s.textfield()}>
				<FieldSlot className="flex min-w-0 flex-1">
					<input
						id={inputId}
						type="text"
						role="combobox"
						autoComplete="off"
						aria-expanded={open}
						aria-controls={listId}
						aria-autocomplete="list"
						aria-activedescendant={
							showList && active >= 0 ? `${listId}-${active}` : undefined
						}
						aria-invalid={error ? true : undefined}
						aria-describedby={error ? hintId : undefined}
						aria-busy={listBusy || undefined}
						placeholder={copy.placeholder}
						value={text}
						className={s.input()}
						onClick={() => setOpen(true)}
						onKeyDown={onKeyDown}
						onChange={(event) => {
							setText(event.target.value);
							setOpen(true);
							setActive(-1);
							if (value) onChange(null);
						}}
					/>
				</FieldSlot>
				<FieldSlot className={s.trailing()}>
					<FieldIcon icon={ChevronDownIcon} flipped={open} />
				</FieldSlot>
			</FieldBox>
			<FieldHint id={hintId} status={status} text={error} />
			{open && (
				<div className="absolute top-full left-0 z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-md border-2 border-border-input bg-surface-overlay p-1 shadow-overlay">
					<div id={listId} role="listbox" aria-label={copy.label}>
						{showList &&
							source.items.map((item, index) => (
								// biome-ignore lint/a11y/useKeyWithClickEvents: the combobox input takes the keys (arrows, Enter)
								<div
									key={item.id}
									id={`${listId}-${index}`}
									role="option"
									aria-selected={value?.id === item.id}
									tabIndex={-1}
									ref={index === source.items.length - 1 ? reachEnd : undefined}
									onPointerDown={(event) => event.preventDefault()}
									onClick={() => choose(item)}
									onFocus={() => setActive(index)}
									className={cn(
										"cursor-pointer rounded-sm px-2 py-2 font-body-sm text-text-bold hover:bg-surface-hovered",
										index === active &&
											"bg-background-selected-bold text-text-inverse",
									)}
								>
									{renderItem(item)}
								</div>
							))}
					</div>
					<PickerMessage
						copy={copy}
						source={source}
						q={q}
						tooShort={tooShort}
					/>
				</div>
			)}
		</div>
	);
}

// What the popup says below its options: the short-search hint, loading, the
// failure, the empty list or no result; nothing once every option shows.
function PickerMessage({
	copy,
	source,
	q,
	tooShort,
}: Readonly<{
	copy: PickerCopy;
	source: PickerSource<unknown>;
	q: string | undefined;
	tooShort: boolean;
}>) {
	const loading = (
		<p
			aria-live="polite"
			className="px-2 py-2 font-body-sm text-text-secondary"
		>
			{copy.loading}
		</p>
	);

	if (tooShort) {
		return (
			<p className="px-2 py-2 font-body-sm text-text-secondary">
				{copy.searchHint}
			</p>
		);
	}
	if (source.pending) return loading;
	if (source.error) {
		return (
			<div className="flex flex-col items-start gap-2 px-2 py-2">
				<p className="font-body-sm text-text-status-danger">{copy.error}</p>
				<Button
					variant="secondary"
					text={copy.retry}
					onPress={source.retry}
					className="w-auto"
				/>
			</div>
		);
	}
	if (source.items.length > 0) return source.loadingMore ? loading : null;
	if (q) {
		return (
			<p className="px-2 py-2 font-body-sm text-text-secondary">
				{copy.noResults(q)}
			</p>
		);
	}
	return (
		<div className="flex flex-col items-start gap-2 px-2 py-2">
			<p className="font-body-sm text-text-secondary">{copy.empty}</p>
			<Link
				href={copy.createHref}
				className="font-body-sm font-medium text-text-link underline focus-visible:outline-2 focus-visible:outline-border-focused"
			>
				{copy.create}
			</Link>
		</div>
	);
}
