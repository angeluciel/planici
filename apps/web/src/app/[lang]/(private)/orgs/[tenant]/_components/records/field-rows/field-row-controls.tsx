"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

// The inputs of a field row. They draw no box: the row is the box, and shows
// the focus and the error. They go inside a `FieldRow`.

const BARE =
	"w-full min-w-0 bg-transparent font-body-sm text-text-primary outline-none placeholder:text-text-secondary disabled:cursor-not-allowed disabled:text-text-disabled disabled:placeholder:text-text-disabled";

export function RowInput({
	className,
	...props
}: Readonly<Omit<ComponentPropsWithoutRef<"input">, "children">>) {
	return (
		<BaseField.Control
			{...props}
			className={cn(
				BARE,
				// the browser's own date text and icon follow the theme too
				props.type === "date" &&
					"in-data-[theme=dark]:scheme-dark not-focus:data-[empty]:text-text-secondary",
				className,
			)}
			data-empty={props.value ? undefined : ""}
		/>
	);
}

// Grows with its text.
export function RowTextarea({
	value,
	onChange,
	...props
}: Readonly<{
	id?: string;
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	disabled?: boolean;
	"aria-required"?: true;
}>) {
	return (
		<BaseField.Control
			{...props}
			value={value}
			onValueChange={(next) => onChange(next)}
			render={
				<textarea
					rows={2}
					className={cn(BARE, "field-sizing-content block resize-none")}
				/>
			}
		/>
	);
}

// A yes/no answer: shows the answer, and a click changes it.
export function RowYesNo({
	id,
	checked,
	onChange,
	yes,
	no,
	disabled,
}: Readonly<{
	id?: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
	yes: string;
	no: string;
	disabled?: boolean;
}>) {
	return (
		<BaseSwitch.Root
			id={id}
			checked={checked}
			onCheckedChange={(next) => onChange(next)}
			disabled={disabled}
			className="block w-full cursor-pointer text-left font-body-sm text-text-primary outline-none data-disabled:cursor-not-allowed data-disabled:text-text-disabled"
		>
			{checked ? yes : no}
		</BaseSwitch.Root>
	);
}
