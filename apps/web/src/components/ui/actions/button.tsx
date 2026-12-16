import type { LucideIcon } from "lucide-react";
import { type HTMLMotionProps, motion } from "motion/react";
import { tv, type VariantProps } from "tailwind-variants";
import { Kbd } from "../display/kbd";

export const buttonVariants = tv({
	slots: {
		root: [
			"group/button w-full flex gap-1.5 px-2 items-center rounded-sm transition-all duration-100 ease-out",
			"text-center font-body-sm font-medium cursor-pointer",
			"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focused",
			"disabled:cursor-not-allowed disabled:border-transparent disabled:bg-background-accent-disabled",
		],
		leading: "shrink-0 group-disabled/button:text-icon-disabled",
		label: "group-disabled/button:text-text-disabled",
		trailing: "shrink-0 group-disabled/button:text-icon-disabled",
	},
	variants: {
		size: {
			md: {
				root: "justify-center h-9",
				label: "text-center",
			},
			lg: {
				root: "justify-between h-full min-h-12 py-2",
				label: "flex-1 text-left",
			},
		},
		variant: {
			primary: {
				root: [
					"bg-background-brand-bold hover:bg-background-brand-bold-hovered active:bg-background-brand-bold-pressed",
					"text-text-inverse",
				],
				leading: "",
				trailing: "",
			},
			secondary: {
				root: [
					"border-[1.5px] border-border",
					"hover:border-border-bold hover:bg-background-accent-inverse-subtle-hovered",
					"active:border-border-focused active:bg-background-accent-inverse-subtle-pressed",
				],
				label:
					"text-icon group-hover/button:text-text-primary group-active/button:text-text-bold",
				leading: "text-icon-brand",
				trailing: "text-icon-brand",
			},
			subtle: {
				root: "hover:bg-background-accent-inverse-subtle-hovered active:bg-background-accent-inverse-subtle-pressed",
				label: "text-text-primary",
				leading: "text-icon",
				trailing: "text-icon",
			},
			warning: {
				root: [
					"bg-background-status-warning-bold hover:bg-background-status-warning-bold-hovered active:bg-background-status-warning-bold-pressed",
				],
				label: "text-text-status-warning-inverse",
				leading: "text-icon-warning-inverse",
				trailing: "text-icon-warning-inverse",
			},
			danger: {
				root: [
					"bg-background-status-danger-bold hover:bg-background-status-danger-bold-hovered active:bg-background-status-danger-bold-pressed",
				],
				label:
					"text-text-status-danger-inverse group-hover/button:text-text-inverse group-active/button:text-text-inverse",
				leading:
					"text-text-status-danger-inverse group-hover/button:text-text-inverse group-active/button:text-text-inverse",
				trailing:
					"text-text-status-danger-inverse group-hover/button:text-text-inverse group-active/button:text-text-inverse",
			},
		},
		iconOnly: {
			true: {
				root: "shrink-0 justify-center gap-0 p-0",
			},
		},
	},
	compoundVariants: [
		{
			iconOnly: true,
			size: "md",
			class: {
				root: "size-9",
			},
		},
		{
			iconOnly: true,
			size: "lg",
			class: {
				root: "size-12",
			},
		},
	],
});

type ButtonVariant = NonNullable<
	VariantProps<typeof buttonVariants>["variant"]
>;
type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

export interface BaseButtonProps extends HTMLMotionProps<"button"> {
	variant: ButtonVariant;
	size?: ButtonSize;
	onPress?: () => void;
}

type TextButtonProps = {
	text: string;
	leadingIcon?: LucideIcon;
	trailingIcon?: LucideIcon;
	// the key that does the same, shown after the text: "Fechar Esc"
	shortcut?: string;
};

type IconButtonProps = {
	text?: never;
	leadingIcon: LucideIcon;
	trailingIcon?: never;
	shortcut?: never;
	"aria-label": string;
};

export type ButtonProps = BaseButtonProps & (TextButtonProps | IconButtonProps);

export function Button({
	leadingIcon: LeadingIcon,
	trailingIcon: TrailingIcon,
	text,
	shortcut,
	type = "button",
	variant,
	size = "md",
	onPress,
	className,
	...props
}: Readonly<ButtonProps>) {
	const iconOnly = text === undefined;
	const s = buttonVariants({ variant, size, iconOnly });
	return (
		<motion.button
			whileHover={{ scale: 1.02 }}
			whileTap={{ scale: 0.95 }}
			transition={{
				type: "spring",
				stiffness: 500,
				damping: 25,
				mass: 0.5,
			}}
			type={type}
			onClick={onPress}
			className={s.root({ class: className })}
			{...props}
		>
			{LeadingIcon && (
				<LeadingIcon className={s.leading()} aria-hidden="true" />
			)}

			{text !== undefined && <span className={s.label()}>{text}</span>}
			{shortcut && (
				<>
					{/* keeps the two words apart in the accessible name */}{" "}
					<Kbd>{shortcut}</Kbd>
				</>
			)}

			{TrailingIcon && <TrailingIcon className={s.trailing()} />}
		</motion.button>
	);
}
