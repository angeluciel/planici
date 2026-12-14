"use client";

import { Field as BaseField } from "@base-ui/react/field";
import type { FieldType } from "@planici/schemas";
import { type ReactNode, useId } from "react";
import { tv } from "tailwind-variants";
import { Skeleton } from "@/components/ui/feedback/skeleton";
import { FIELD_ICONS } from "./field-icons";

// One field of a record (SPEC-0017 R6): icon, label, then the value or the
// input. Side by side on wide screens, the label above on narrow ones. A long
// text has its label above on every width.
const fieldRow = tv({
	slots: {
		root: "flex w-full min-w-0 flex-col gap-0.5 rounded-md py-2 pr-3 pl-2",
		head: "flex min-w-0 gap-3",
		icon: "mt-0.5 size-4 shrink-0 text-icon-subtle",
		label: "min-w-0 break-words font-body-sm text-text-secondary",
		content:
			"flex min-w-0 flex-1 flex-col gap-1 pl-7 font-body-sm text-text-primary",
	},
	variants: {
		layout: {
			row: {
				root: "md:flex-row md:gap-3",
				head: "md:w-57 md:shrink-0",
				content: "md:pl-0",
			},
			block: {
				root: "mt-2 gap-1 first:mt-0",
				label: "font-medium text-text-primary",
			},
		},
		editable: {
			true: {
				root: "outline-1 outline-transparent -outline-offset-1 transition-colors duration-100 focus-within:bg-surface-sunken focus-within:outline-border-focused has-data-popup-open:bg-surface-sunken has-data-popup-open:outline-border-focused not-focus-within:not-has-data-popup-open:hover:bg-surface-hovered",
			},
		},
		invalid: {
			true: {
				root: "outline-border-danger focus-within:outline-border-danger",
				label: "text-text-status-danger",
			},
		},
	},
});

const layoutOf = (type: FieldType) =>
	type === "long_text" ? ("block" as const) : ("row" as const);

const ROWS = "flex w-full flex-col gap-0.5";

// The rows of a new or edit page.
export function FieldRows({ children }: Readonly<{ children: ReactNode }>) {
	return <div className={ROWS}>{children}</div>;
}

// The rows of a details page: names and their values.
export function FieldViewRows({ children }: Readonly<{ children: ReactNode }>) {
	return <dl className={ROWS}>{children}</dl>;
}

const SKELETON_LABELS = ["w-18", "w-28", "w-36"];

// The rows while the record loads (SPEC-0017 §8). `label` is read to screen
// readers.
export function FieldRowsSkeleton({
	label,
	rows = 5,
}: Readonly<{ label: string; rows?: number }>) {
	const s = fieldRow({ layout: "row" });
	return (
		<div aria-busy="true" className={ROWS}>
			<output className="sr-only">{label}</output>
			{Array.from({ length: rows }, (_, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: identical placeholders, never reordered
				<div key={index} className={s.root()}>
					<div className={s.head({ class: "h-5 items-center" })}>
						<Skeleton className="size-4 shrink-0 rounded-sm" />
						<Skeleton className={`h-3 ${SKELETON_LABELS[index % 3]}`} />
					</div>
					<div className={s.content({ class: "h-5 justify-center" })}>
						<Skeleton className="h-3 w-44 max-w-full" />
					</div>
				</div>
			))}
		</div>
	);
}

// A field and its value. `children` is the value, and anything that goes with
// it (the "Mostrar" control, "Preenchimento pendente").
export function FieldViewRow({
	type,
	label,
	children,
}: Readonly<{ type: FieldType; label: string; children: ReactNode }>) {
	const s = fieldRow({ layout: layoutOf(type) });
	const Icon = FIELD_ICONS[type];
	return (
		<div className={s.root()}>
			<dt className={s.head()}>
				<Icon aria-hidden="true" className={s.icon()} />
				<span className={s.label()}>{label}</span>
			</dt>
			<dd className={s.content()}>
				<div className="flex flex-wrap items-center gap-x-2 gap-y-1 whitespace-pre-line break-words">
					{children}
				</div>
			</dd>
		</div>
	);
}

type FieldRowProps = {
	type: FieldType;
	label: string;
	required?: boolean;
	// shown under the input; the error takes the place of the help
	error?: string;
	help?: string;
	disabled?: boolean;
	children: ReactNode;
};

// A field and its input, which gets its name and its messages from here: any
// Base UI control, or `Field.Control`.
export function FieldRow({
	type,
	label,
	required,
	error,
	help,
	disabled,
	children,
}: Readonly<FieldRowProps>) {
	const invalid = Boolean(error);
	const s = fieldRow({ layout: layoutOf(type), editable: true, invalid });
	const Icon = FIELD_ICONS[type];
	// a button is not something a native label can name
	const button = type === "select";
	return (
		<BaseField.Root invalid={invalid} disabled={disabled} className={s.root()}>
			<div className={s.head()}>
				<Icon aria-hidden="true" className={s.icon()} />
				<BaseField.Label
					nativeLabel={!button}
					render={button ? <div /> : undefined}
					className={s.label()}
				>
					{label}
					{required && <RequiredMark />}
				</BaseField.Label>
			</div>
			<div className={s.content()}>
				{children}
				<FieldRowMessage error={error} help={help} />
			</div>
		</BaseField.Root>
	);
}

// A field made of several inputs, each with its own label (an address).
export function FieldGroupRow({
	type,
	label,
	required,
	error,
	help,
	disabled,
	children,
}: Readonly<FieldRowProps>) {
	const id = useId();
	const s = fieldRow({
		layout: layoutOf(type),
		editable: true,
		invalid: Boolean(error),
	});
	const Icon = FIELD_ICONS[type];
	const message = error ?? help;
	return (
		<fieldset
			aria-labelledby={`${id}-label`}
			aria-describedby={message ? `${id}-message` : undefined}
			disabled={disabled}
			className={s.root()}
		>
			<div className={s.head()}>
				<Icon aria-hidden="true" className={s.icon()} />
				<span id={`${id}-label`} className={s.label()}>
					{label}
					{required && <RequiredMark />}
				</span>
			</div>
			<div className={s.content()}>
				{message && (
					<p
						id={`${id}-message`}
						role={error ? "alert" : undefined}
						className={error ? ERROR : HELP}
					>
						{message}
					</p>
				)}
				{children}
			</div>
		</fieldset>
	);
}

const HELP = "font-body-caption text-text-secondary";
const ERROR = "font-body-caption text-text-status-danger";

// The error or help line of the Base UI field around it.
export function FieldRowMessage({
	error,
	help,
}: Readonly<{ error?: string; help?: string }>) {
	if (error)
		return (
			<BaseField.Error match role="alert" className={ERROR}>
				{error}
			</BaseField.Error>
		);
	if (help)
		return (
			<BaseField.Description className={HELP}>{help}</BaseField.Description>
		);
	return null;
}

export function RequiredMark() {
	return <span className="text-text-status-danger"> *</span>;
}
