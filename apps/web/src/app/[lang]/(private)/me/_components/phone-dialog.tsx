"use client";

import {
	DEFAULT_PHONE_COUNTRY,
	formatPhoneAsYouType,
	joinPhone,
	type Profile,
	phoneCountries,
	splitPhone,
	UpdatePhoneSchema,
} from "@planici/schemas";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/actions/button";
import { SpinnerIcon } from "@/components/ui/feedback/spinner-icon";
import { useToast } from "@/components/ui/feedback/toast";
import { Input } from "@/components/ui/inputs/input";
import { Select } from "@/components/ui/inputs/select";
import { usePathname, useRouter } from "@/i18n/navigation";
import { updatePhone } from "@/lib/api/profile";
import { isSignedOut } from "@/lib/api/signed-out";
import { useRequiredProfile } from "@/lib/profile";
import { ProfileDialog } from "./profile-dialog";
import { useProfileMessage } from "./profile-messages";

type CountryCode = ReturnType<typeof phoneCountries>[number]["code"];

// "Telefone" (SPEC-0011 §4.6, R18): the country picks the dialing code, the
// number is checked for it before anything is sent.
export function PhoneDialog({
	open,
	onClose,
	profile,
}: Readonly<{ open: boolean; onClose: () => void; profile: Profile }>) {
	const t = useTranslations("profile");
	const locale = useLocale();
	const message = useProfileMessage();
	const toast = useToast();
	const router = useRouter();
	const pathname = usePathname();
	const { setProfile } = useRequiredProfile();
	const formId = useId();
	const countryId = useId();

	const options = useMemo(() => {
		const names = new Intl.DisplayNames(locale, { type: "region" });
		return phoneCountries()
			.map(({ code, dialingCode }) => ({
				value: code,
				label: `${names.of(code) ?? code} (+${dialingCode})`,
			}))
			.sort((a, b) => a.label.localeCompare(b.label, locale));
	}, [locale]);

	const stored = profile.phone ? splitPhone(profile.phone) : null;
	const [country, setCountry] = useState<CountryCode>(
		stored?.country ?? (DEFAULT_PHONE_COUNTRY as CountryCode),
	);
	const [number, setNumber] = useState(
		stored ? formatPhoneAsYouType(stored.country, stored.national) : "",
	);
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	async function save(phone: string | null) {
		setSaving(true);
		const result = await updatePhone(
			phone === null ? { phone } : { phone, country },
		);
		setSaving(false);

		if (result.ok) {
			setProfile(result.profile);
			toast.show(
				phone === null ? t("phone.removedToast") : t("phone.savedToast"),
			);
			onClose();
			return;
		}
		if (isSignedOut(result.error)) {
			router.replace({ pathname: "/login", query: { next: pathname } });
		} else if (result.error === "phone.invalid") {
			setError(message("phone.invalid"));
		} else {
			toast.show(message(result.error), "danger");
		}
	}

	async function submit(event: FormEvent) {
		event.preventDefault();
		if (saving) return;

		// R18: an empty number removes the phone
		if (number.trim() === "") {
			await save(null);
			return;
		}
		// R18: valid for the chosen country, not only for its dialing code
		const parsed = UpdatePhoneSchema.safeParse({
			phone: joinPhone(country, number),
			country,
		});
		if (!parsed.success || parsed.data.phone === null) {
			setError(message("phone.invalid"));
			return;
		}
		await save(parsed.data.phone);
	}

	return (
		<ProfileDialog
			open={open}
			onClose={onClose}
			dismissible={!saving}
			title={t("phone.title")}
			primary={
				<Button
					type="submit"
					form={formId}
					variant="primary"
					text={saving ? t("personal.saving") : t("personal.save")}
					leadingIcon={saving ? SpinnerIcon : undefined}
					disabled={saving}
				/>
			}
			secondary={
				<>
					<Button
						variant="secondary"
						text={t("personal.cancel")}
						onPress={onClose}
						disabled={saving}
					/>
					{profile.phone && (
						<Button
							variant="subtle"
							text={t("phone.remove")}
							onPress={() => void save(null)}
							disabled={saving}
						/>
					)}
				</>
			}
		>
			<form
				id={formId}
				noValidate
				onSubmit={submit}
				className="flex flex-col gap-3"
			>
				<div className="flex flex-col gap-1">
					<label htmlFor={countryId} className="font-body-sm font-medium">
						{t("phone.country")}
					</label>
					<Select
						id={countryId}
						label={t("phone.country")}
						value={country}
						options={options}
						disabled={saving}
						onValueChange={(next) => {
							setCountry(next as CountryCode);
							setNumber((current) =>
								formatPhoneAsYouType(next as CountryCode, current),
							);
							setError(null);
						}}
					/>
				</div>
				<Input
					label={t("phone.number")}
					type="tel"
					inputMode="tel"
					autoComplete="tel-national"
					value={number}
					onChange={(event) => {
						setNumber(formatPhoneAsYouType(country, event.target.value));
						setError(null);
					}}
					status={error ? "error" : "default"}
					help={error ?? t("phone.hint")}
					disabled={saving}
				/>
			</form>
		</ProfileDialog>
	);
}
