"use client";

import { FileTextIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useId } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { Tag } from "@/components/ui/tag";
import { type ClientRow, PhoneText } from "./clients-table";

// The selected client, beside the table (SPEC-0018 R5). It shows no
// custom-field value, only how many more fields the client's page has. It is
// narrower in a container under 60rem, beside the table.
export function ClientDetailsCard({
	client,
	href,
	editHref,
	menu,
	onClose,
}: Readonly<{
	client: ClientRow & { formVersion: number; customFieldCount: number };
	href: string;
	editHref: string;
	menu: ReactNode;
	onClose: () => void;
}>) {
	const t = useTranslations("clients");
	const titleId = useId();

	return (
		<section
			aria-labelledby={titleId}
			className="flex w-96 @max-[60rem]:w-80 flex-col rounded-lg border border-border bg-surface-sunken"
		>
			<div className="flex flex-col gap-5 p-5">
				<header className="flex items-start gap-3">
					<div className="flex min-w-0 flex-1 flex-col gap-0.5">
						<h2
							id={titleId}
							className="break-words font-heading-sm text-text-bold"
						>
							{client.name}
						</h2>
						<p className="font-body-sm text-text-secondary">
							{t("card.version", {
								form: client.formName,
								version: client.formVersion,
							})}
						</p>
						{client.status === "inactive" && (
							<span className="mt-1">
								<Tag>{t("list.inactiveBadge")}</Tag>
							</span>
						)}
					</div>
					<button
						type="button"
						aria-label={t("card.close")}
						onClick={onClose}
						className="-m-2 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-icon-subtle hover:bg-surface-hovered hover:text-icon focus-visible:outline-2 focus-visible:outline-border-focused active:bg-surface-pressed"
					>
						<XIcon aria-hidden="true" className="size-5" />
					</button>
				</header>

				<dl className="flex flex-col gap-3">
					<Fact label={t("list.column.email")}>{client.email}</Fact>
					<Fact label={t("list.column.phone")}>
						<PhoneText phone={client.phone} />
					</Fact>
				</dl>

				{client.customFieldCount > 0 && (
					<p className="flex items-start gap-2 font-body-sm text-text-secondary">
						<FileTextIcon
							aria-hidden="true"
							className="mt-0.5 size-4 shrink-0 text-icon-subtle"
						/>
						{t("card.moreFields", { count: client.customFieldCount })}
					</p>
				)}
			</div>

			<footer className="flex items-center gap-2 border-border border-t px-5 py-3">
				<ButtonLink href={href} variant="primary" text={t("list.openPage")} />
				<ButtonLink href={editHref} variant="secondary" text={t("form.edit")} />
				<div className="ml-auto">{menu}</div>
			</footer>
		</section>
	);
}

function Fact({
	label,
	children,
}: Readonly<{ label: string; children: ReactNode }>) {
	return (
		<div className="flex min-w-0 flex-col gap-0.5 rounded-md bg-surface px-4 py-3 @max-[60rem]:px-3">
			<dt className="font-body-caption text-text-secondary">{label}</dt>
			<dd className="break-words font-heading-sm text-text-primary">
				{children}
			</dd>
		</div>
	);
}
