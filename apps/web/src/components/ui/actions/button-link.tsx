import { Link } from "@/i18n/navigation";
import { type ButtonProps, buttonVariants } from "./button";

type ButtonLinkProps = Pick<
	ButtonProps,
	"variant" | "size" | "leadingIcon" | "trailingIcon" | "className"
> & { href: string; text: string };

// A link to another page that looks like a Button, as wide as its text.
export function ButtonLink({
	href,
	text,
	variant,
	size = "md",
	leadingIcon: LeadingIcon,
	trailingIcon: TrailingIcon,
	className,
}: Readonly<ButtonLinkProps>) {
	const s = buttonVariants({ variant, size });
	return (
		<Link
			href={href}
			className={s.root({ class: ["w-fit shrink-0", className] })}
		>
			{LeadingIcon && <LeadingIcon aria-hidden className={s.leading()} />}
			<span className={s.label()}>{text}</span>
			{TrailingIcon && <TrailingIcon aria-hidden className={s.trailing()} />}
		</Link>
	);
}
