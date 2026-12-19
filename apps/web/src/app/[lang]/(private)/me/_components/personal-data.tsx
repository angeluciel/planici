"use client";

import { formatPhoneInternational } from "@planici/schemas";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useId, useState } from "react";
import { useTimeFormat } from "@/lib/agenda/time-format";
import { useRequiredProfile } from "@/lib/profile";
import { ChangeEmailDialog } from "./change-email-dialog";
import { EditPersonalDataDialog } from "./edit-personal-data-dialog";
import { LanguageDialog } from "./language-dialog";
import { PageHeader } from "./page-header";
import { PhoneDialog } from "./phone-dialog";
import { ProfileRow } from "./profile-row";
import { LoadError, LoadingNote } from "./profile-states";

type Kind = "personal" | "email" | "phone" | "language";

// "Dados pessoais" (SPEC-0011 §4.1 step 5): one row per datum, and the dialogs the
// rows open.
export function PersonalData({ back }: Readonly<{ back?: ReactNode }>) {
	const t = useTranslations("profile");
	const locale = useLocale();
	const time = useTimeFormat();
	const { state, profile, reload } = useRequiredProfile();
	const base = useId();
	const titleId = `${base}-title`;
	const [open, setOpen] = useState<{ kind: Kind; times: number } | null>(null);
	const [times, setTimes] = useState(0);

	function show(kind: Kind) {
		setTimes(times + 1);
		setOpen({ kind, times: times + 1 });
	}
	const close = () => setOpen(null);

	const loading = state.status === "loading";
	const rowId = (name: string) => `${base}-${name}`;

	let created: ReactNode = null;
	if (profile) {
		const at = new Date(profile.createdAt);
		const day = new Intl.DateTimeFormat(locale, {
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
		}).format(at);
		const country = profile.createdCountry
			? new Intl.DisplayNames(locale, { type: "region" }).of(
					profile.createdCountry,
				)
			: null;
		created = (
			<>
				{day}, {time.clock(at)}
				{country && <span className="block">{country}</span>}
			</>
		);
	}

	return (
		<section className="flex flex-col gap-8">
			<PageHeader
				id={titleId}
				title={t("personal.title")}
				subtitle={t("personal.subtitle")}
				back={back}
			/>
			{state.status === "error" ? (
				<LoadError onRetry={reload} />
			) : (
				<>
					{loading && <LoadingNote />}
					<ul aria-labelledby={titleId} className="flex flex-col gap-4">
						<ProfileRow
							id={rowId("name")}
							label={t("personal.name")}
							value={profile?.name ?? null}
							onOpen={() => show("personal")}
						/>
						<ProfileRow
							id={rowId("surname")}
							label={t("personal.surname")}
							value={profile?.surname ?? null}
							onOpen={() => show("personal")}
						/>
						<ProfileRow
							id={rowId("slug")}
							label={t("personal.slug")}
							value={profile ? `@${profile.slug}` : null}
							onOpen={() => show("personal")}
						/>
						<ProfileRow
							id={rowId("email")}
							label={t("email.title")}
							value={profile?.email ?? null}
							onOpen={profile?.hasPassword ? () => show("email") : undefined}
							note={
								profile?.hasPassword === false
									? t("email.googleOnly")
									: undefined
							}
						/>
						<ProfileRow
							id={rowId("phone")}
							label={t("phone.title")}
							value={
								profile
									? profile.phone
										? formatPhoneInternational(profile.phone)
										: t("phone.empty")
									: null
							}
							onOpen={() => show("phone")}
						/>
						<ProfileRow
							id={rowId("language")}
							label={t("language.title")}
							value={
								profile
									? t(
											(profile.preferences.language ?? locale) === "en-US"
												? "language.enUS"
												: "language.ptBR",
										)
									: null
							}
							onOpen={() => show("language")}
						/>
						<li aria-hidden="true" role="presentation" className="px-3">
							<hr className="border-border" />
						</li>
						<ProfileRow
							id={rowId("created")}
							label={t("createdAt")}
							value={created}
						/>
					</ul>
				</>
			)}
			{profile && (
				<>
					<EditPersonalDataDialog
						key={`personal-${times}`}
						open={open?.kind === "personal"}
						onClose={close}
						profile={profile}
					/>
					<ChangeEmailDialog
						key={`email-${times}`}
						open={open?.kind === "email"}
						onClose={close}
						profile={profile}
					/>
					<PhoneDialog
						key={`phone-${times}`}
						open={open?.kind === "phone"}
						onClose={close}
						profile={profile}
					/>
					<LanguageDialog
						key={`language-${times}`}
						open={open?.kind === "language"}
						onClose={close}
					/>
				</>
			)}
		</section>
	);
}
