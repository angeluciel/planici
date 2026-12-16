import { tv, type VariantProps } from "tailwind-variants";

// The look every text field shares (Figma: input-field).
export const inputVariants = tv({
	slots: {
		root: "flex w-full min-w-80 flex-col",
		label: "flex w-full items-center pb-1.5 font-body-sm font-medium",
		// the border is always there, so no state moves the layout
		textfield: [
			"flex w-full cursor-text items-center gap-2 rounded-md border px-2.75",
			"transition-[color,background-color,border-color,box-shadow] duration-150 ease-out",
		],
		leading: "shrink-0 text-icon-subtle [&_svg]:size-4",
		input:
			"flex w-full min-w-0 flex-1 items-center bg-transparent py-1.75 font-body-md focus:outline-none",
		trailing: "shrink-0 text-icon-subtle [&_svg]:size-4",
		// a trailing icon that can be pressed: 32px to hit, without growing the field
		trailingButton:
			"-m-2 cursor-pointer rounded-md p-2 focus-visible:outline-2 focus-visible:outline-border-focused disabled:cursor-not-allowed",
		hint: "min-h-5.5 w-full pt-1.5 font-body-caption",
		hintIcon: "size-4 shrink-0",
	},
	variants: {
		// primary: forms and dialogs. secondary: search, filters and inline edits.
		variant: {
			primary: {},
			secondary: {},
		},
		status: {
			default: {},
			error: { hintIcon: "text-icon-danger" },
			success: { hintIcon: "text-icon-success" },
		},
		disabled: {
			true: {
				label: "text-text-disabled",
				textfield: "cursor-not-allowed bg-background-skeleton-subtle",
				leading: "opacity-40",
				input:
					"cursor-not-allowed text-text-disabled placeholder:text-text-disabled",
				trailing: "opacity-40",
				hint: "text-text-disabled",
			},
			false: {
				label: "text-text-primary",
				textfield:
					"focus-within:ring-3 focus-within:ring-background-brand-subtler",
				input: "text-text-primary placeholder:text-text-secondary",
			},
		},
	},
	compoundVariants: [
		{
			variant: "primary",
			disabled: true,
			class: { textfield: "border-border-disabled" },
		},
		{
			variant: "secondary",
			disabled: true,
			class: { textfield: "border-transparent" },
		},
		{
			variant: "primary",
			disabled: false,
			class: { textfield: "bg-surface-sunken" },
		},
		{
			variant: "primary",
			status: "default",
			disabled: false,
			class: {
				textfield:
					"border-border-input focus-within:border-border-brand not-focus-within:hover:border-background-accent-gray-bold-pressed",
			},
		},
		{
			variant: "secondary",
			status: "default",
			disabled: false,
			class: {
				textfield:
					"border-transparent bg-background-accent-inverse-subtle focus-within:border-border-brand focus-within:bg-surface-sunken not-focus-within:hover:bg-background-accent-inverse-subtle-hovered",
			},
		},
		{
			variant: "secondary",
			status: "error",
			disabled: false,
			class: { textfield: "bg-background-status-danger" },
		},
		{
			variant: "secondary",
			status: "success",
			disabled: false,
			class: { textfield: "bg-background-status-success" },
		},
		{
			status: "default",
			disabled: false,
			class: { hint: "text-text-secondary" },
		},
		{
			status: "error",
			disabled: false,
			class: {
				textfield: "border-border-danger",
				hint: "text-text-status-danger",
			},
		},
		{
			status: "success",
			disabled: false,
			class: {
				textfield: "border-border-success",
				hint: "text-text-status-success",
			},
		},
	],
	defaultVariants: { variant: "primary", status: "default", disabled: false },
});

type InputVariants = VariantProps<typeof inputVariants>;

export type FieldStatus = NonNullable<InputVariants["status"]>;
export type FieldVariant = NonNullable<InputVariants["variant"]>;
